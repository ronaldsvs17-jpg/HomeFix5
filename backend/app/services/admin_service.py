"""Servicio de administraci?n: auth admin, auditor?a, m?tricas y gesti?n."""
from __future__ import annotations

import json
from datetime import datetime, timedelta, timezone
from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import verify_password, create_access_token, hash_password
from app.models.usuario import Usuario, RolUsuario, EstadoCuentaInterno, TipoDocumento, Sexo
from app.models.postulacion_turno import PostulacionTurno
from app.models.postulados import Postulados
from app.models.reporte import Reporte, EstadoReporte
from app.models.categoria_oficio import CategoriaOficio
from app.models.admin_audit_log import AdminAuditLog
from app.models.login_attempt import LoginAttempt
from app.schemas.admin import AdminCreateRequest


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _as_utc(value: Optional[datetime]) -> Optional[datetime]:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


class AdminService:
    def __init__(self, db: Session):
        self.db = db

    # ---------------- auditor?a ----------------
    def audit(self, *, admin: Usuario, accion: str, entidad: str | None = None, entidad_id: str | int | None = None, detalle: dict | str | None = None, ip: str | None = None) -> None:
        detail_str = detalle if isinstance(detalle, str) or detalle is None else json.dumps(detalle, ensure_ascii=False, default=str)
        self.db.add(AdminAuditLog(
            admin_id=admin.id_usuario,
            admin_email=admin.email,
            accion=accion,
            entidad=entidad,
            entidad_id=str(entidad_id) if entidad_id is not None else None,
            detalle=detail_str,
            ip_address=ip,
        ))
        self.db.commit()

    # ---------------- rate limit / lockout ----------------
    def _attempt_key(self, scope: str, email: str) -> LoginAttempt | None:
        return self.db.query(LoginAttempt).filter(LoginAttempt.scope == scope, LoginAttempt.email == email).first()

    def check_login_allowed(self, *, scope: str, email: str) -> None:
        row = self._attempt_key(scope, email)
        if not row:
            return
        now = _utcnow()
        blocked_until = _as_utc(row.blocked_until)
        if blocked_until and blocked_until > now:
            remaining = int((blocked_until - now).total_seconds() // 60) + 1
            raise HTTPException(status_code=status.HTTP_429_TOO_MANY_REQUESTS, detail=f"Cuenta bloqueada temporalmente por intentos fallidos. Intenta en {remaining} min.")
        # reset window if old
        window_start = _as_utc(row.window_started_at) or now
        if now - window_start > timedelta(minutes=settings.ADMIN_LOGIN_WINDOW_MINUTES):
            row.failed_count = 0
            row.window_started_at = now
            row.blocked_until = None
            self.db.commit()

    def register_login_failure(self, *, scope: str, email: str, ip: str | None = None) -> None:
        now = _utcnow()
        row = self._attempt_key(scope, email)
        if not row:
            row = LoginAttempt(scope=scope, email=email, ip_address=ip, failed_count=0, window_started_at=now)
            self.db.add(row)
        window_start = _as_utc(row.window_started_at) or now
        if now - window_start > timedelta(minutes=settings.ADMIN_LOGIN_WINDOW_MINUTES):
            row.failed_count = 0
            row.window_started_at = now
            row.blocked_until = None
        row.failed_count = (row.failed_count or 0) + 1
        row.last_failed_at = now
        row.ip_address = ip or row.ip_address
        if row.failed_count >= settings.ADMIN_LOGIN_MAX_ATTEMPTS:
            row.blocked_until = now + timedelta(minutes=settings.ADMIN_LOGIN_BLOCK_MINUTES)
        self.db.commit()

    def clear_login_failures(self, *, scope: str, email: str) -> None:
        row = self._attempt_key(scope, email)
        if row:
            self.db.delete(row)
            self.db.commit()

    # ---------------- auth admin ----------------
    def login_admin(self, *, email: str, password: str, ip: str | None = None) -> str:
        email_norm = str(email).strip().lower()
        scope = "admin"
        self.check_login_allowed(scope=scope, email=email_norm)
        user = self.db.query(Usuario).filter(func.lower(Usuario.email) == email_norm).first()
        if not user or not verify_password(password, user.password_hash):
            self.register_login_failure(scope=scope, email=email_norm, ip=ip)
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciales de administrador inv?lidas")
        if user.rol_usuario != RolUsuario.ADMINISTRADOR:
            self.register_login_failure(scope=scope, email=email_norm, ip=ip)
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="No tienes permisos de administrador")
        if user.estado_cuenta_interno == EstadoCuentaInterno.DESACTIVADO:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="La cuenta de administrador est? desactivada")
        self.clear_login_failures(scope=scope, email=email_norm)
        token = create_access_token(subject=user.email, extra_claims={"rol": user.rol_usuario.value, "uid": user.id_usuario})
        self.audit(admin=user, accion="admin.login", entidad="usuario", entidad_id=user.id_usuario, ip=ip)
        return token

    # ---------------- users ----------------
    def list_users(self, *, q: str | None = None, rol: str | None = None, estado: str | None = None, skip: int = 0, limit: int = 50):
        query = self.db.query(Usuario)
        if q:
            like = f"%{q.strip().lower()}%"
            query = query.filter(or_(func.lower(Usuario.nombre).like(like), func.lower(Usuario.apellido).like(like), func.lower(Usuario.email).like(like), Usuario.numero_documento.like(f"%{q.strip()}%")))
        if rol:
            query = query.filter(Usuario.rol_usuario == RolUsuario(rol))
        if estado:
            query = query.filter(Usuario.estado_cuenta_interno == EstadoCuentaInterno(estado))
        total = query.count()
        items = query.order_by(Usuario.fecha_creacion.desc()).offset(skip).limit(limit).all()
        return total, items

    def set_user_status(self, *, admin: Usuario, user_id: int, estado: EstadoCuentaInterno, ip: str | None = None):
        user = self.db.query(Usuario).filter(Usuario.id_usuario == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
        if user.id_usuario == admin.id_usuario and estado == EstadoCuentaInterno.DESACTIVADO:
            raise HTTPException(status_code=400, detail="No puedes desactivar tu propia cuenta de administrador")
        before = user.estado_cuenta_interno.value
        user.estado_cuenta_interno = estado
        self.db.commit()
        self.db.refresh(user)
        self.audit(admin=admin, accion="usuario.cambiar_estado", entidad="usuario", entidad_id=user_id, detalle={"antes": before, "despues": estado.value}, ip=ip)
        return user

    def verify_user(self, *, admin: Usuario, user_id: int, verified: bool = True, ip: str | None = None):
        user = self.db.query(Usuario).filter(Usuario.id_usuario == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
        # Columna verificado puede no existir en DB vieja; la manejamos de forma segura
        if hasattr(user, "verificado"):
            user.verificado = verified
            self.db.commit()
            self.db.refresh(user)
        self.audit(admin=admin, accion="usuario.verificar", entidad="usuario", entidad_id=user_id, detalle={"verificado": verified}, ip=ip)
        return user

    def delete_user(self, *, admin: Usuario, user_id: int, ip: str | None = None):
        user = self.db.query(Usuario).filter(Usuario.id_usuario == user_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="Usuario no encontrado")
        if user.id_usuario == admin.id_usuario:
            raise HTTPException(status_code=400, detail="No puedes eliminar tu propia cuenta")
        if user.rol_usuario == RolUsuario.ADMINISTRADOR:
            # only allow if there is another admin
            admins = self.db.query(func.count(Usuario.id_usuario)).filter(Usuario.rol_usuario == RolUsuario.ADMINISTRADOR).scalar() or 0
            if admins <= 1:
                raise HTTPException(status_code=400, detail="No se puede eliminar el ?ltimo administrador")
        email = user.email
        self.db.delete(user)
        self.db.commit()
        self.audit(admin=admin, accion="usuario.eliminar", entidad="usuario", entidad_id=user_id, detalle={"email": email}, ip=ip)

    # ---------------- admins ----------------
    def list_admins(self):
        return self.db.query(Usuario).filter(Usuario.rol_usuario == RolUsuario.ADMINISTRADOR).order_by(Usuario.fecha_creacion.desc()).all()

    def create_admin(self, *, admin: Usuario, data: AdminCreateRequest, ip: str | None = None):
        email_norm = str(data.email).strip().lower()
        exists = self.db.query(Usuario).filter(func.lower(Usuario.email) == email_norm).first()
        if exists:
            raise HTTPException(status_code=400, detail="El email ya est? registrado")
        exists_doc = self.db.query(Usuario).filter(Usuario.numero_documento == data.numero_documento).first()
        if exists_doc:
            raise HTTPException(status_code=400, detail="El documento ya est? registrado")
        from datetime import date
        try:
            fecha = date.fromisoformat(data.fecha_nacimiento)
        except Exception:
            raise HTTPException(status_code=400, detail="Fecha de nacimiento inv?lida (YYYY-MM-DD)")
        user = Usuario(
            tipo_documento=data.tipo_documento,
            numero_documento=data.numero_documento,
            nombre=data.nombre.strip(),
            apellido=data.apellido.strip(),
            fecha_nacimiento=fecha,
            sexo=data.sexo,
            telefono=data.telefono.strip(),
            email=email_norm,
            password_hash=hash_password(data.password),
            estado_cuenta_interno=EstadoCuentaInterno.DISPONIBLE,
            rol_usuario=RolUsuario.ADMINISTRADOR,
        )
        if hasattr(user, "verificado"):
            user.verificado = True
        self.db.add(user)
        self.db.commit()
        self.db.refresh(user)
        self.audit(admin=admin, accion="admin.crear", entidad="usuario", entidad_id=user.id_usuario, detalle={"email": email_norm}, ip=ip)
        return user

    # ---------------- m?tricas ----------------
    def metrics(self):
        total = self.db.query(func.count(Usuario.id_usuario)).scalar() or 0
        empleadores = self.db.query(func.count(Usuario.id_usuario)).filter(Usuario.rol_usuario == RolUsuario.CONTRATISTA).scalar() or 0
        empleados = self.db.query(func.count(Usuario.id_usuario)).filter(Usuario.rol_usuario == RolUsuario.EMPLEADO).scalar() or 0
        admins = self.db.query(func.count(Usuario.id_usuario)).filter(Usuario.rol_usuario == RolUsuario.ADMINISTRADOR).scalar() or 0
        desactivados = self.db.query(func.count(Usuario.id_usuario)).filter(Usuario.estado_cuenta_interno == EstadoCuentaInterno.DESACTIVADO).scalar() or 0
        ofertas = self.db.query(func.count(PostulacionTurno.id_postulacion_turno)).scalar() or 0
        postulaciones = self.db.query(func.count(Postulados.id_postulado)).scalar() or 0
        reportes_abiertos = self.db.query(func.count(Reporte.id_reporte)).filter(Reporte.estado == EstadoReporte.ABIERTO).scalar() or 0
        return {
            "total_usuarios": total,
            "total_empleadores": empleadores,
            "total_empleados": empleados,
            "total_admins": admins,
            "usuarios_desactivados": desactivados,
            "total_ofertas": ofertas,
            "total_postulaciones": postulaciones,
            "total_reportes_abiertos": reportes_abiertos,
        }

    # ---------------- ofertas ----------------
    def list_ofertas(self, *, q: str | None = None, skip: int = 0, limit: int = 50):
        query = self.db.query(PostulacionTurno)
        if q:
            like = f"%{q.strip().lower()}%"
            query = query.filter(or_(func.lower(PostulacionTurno.tipo_labor).like(like), func.lower(PostulacionTurno.especificacion_labor).like(like)))
        total = query.count()
        items = query.order_by(PostulacionTurno.fecha_creacion.desc()).offset(skip).limit(limit).all()
        return total, items

    def set_oferta_estado(self, *, admin: Usuario, oferta_id: int, estado: str, ip: str | None = None):
        oferta = self.db.query(PostulacionTurno).filter(PostulacionTurno.id_postulacion_turno == oferta_id).first()
        if not oferta:
            raise HTTPException(status_code=404, detail="Oferta no encontrada")
        before = oferta.estado_postulacion.value if hasattr(oferta.estado_postulacion, 'value') else str(oferta.estado_postulacion)
        # reuse existing enum
        from app.models.postulacion_turno import EstadoPostulacion
        oferta.estado_postulacion = EstadoPostulacion(estado)
        self.db.commit()
        self.db.refresh(oferta)
        self.audit(admin=admin, accion="oferta.moderar", entidad="postulacion_turno", entidad_id=oferta_id, detalle={"antes": before, "despues": estado}, ip=ip)
        return oferta

    def delete_oferta(self, *, admin: Usuario, oferta_id: int, ip: str | None = None):
        oferta = self.db.query(PostulacionTurno).filter(PostulacionTurno.id_postulacion_turno == oferta_id).first()
        if not oferta:
            raise HTTPException(status_code=404, detail="Oferta no encontrada")
        self.db.delete(oferta)
        self.db.commit()
        self.audit(admin=admin, accion="oferta.eliminar", entidad="postulacion_turno", entidad_id=oferta_id, ip=ip)

    # ---------------- reportes ----------------
    def list_reportes(self, *, estado: str | None = None, skip: int = 0, limit: int = 50):
        query = self.db.query(Reporte)
        if estado:
            query = query.filter(Reporte.estado == EstadoReporte(estado))
        total = query.count()
        items = query.order_by(Reporte.created_at.desc()).offset(skip).limit(limit).all()
        return total, items

    def set_reporte_estado(self, *, admin: Usuario, reporte_id: int, estado: str, resolucion: str | None = None, ip: str | None = None):
        rep = self.db.query(Reporte).filter(Reporte.id_reporte == reporte_id).first()
        if not rep:
            raise HTTPException(status_code=404, detail="Reporte no encontrado")
        before = rep.estado.value
        rep.estado = EstadoReporte(estado)
        if resolucion is not None:
            rep.resolucion = resolucion
        rep.resuelto_por = admin.id_usuario
        self.db.commit()
        self.db.refresh(rep)
        self.audit(admin=admin, accion="reporte.actualizar", entidad="reporte", entidad_id=reporte_id, detalle={"antes": before, "despues": estado}, ip=ip)
        return rep

    # ---------------- categor?as ----------------
    def list_categorias(self):
        return self.db.query(CategoriaOficio).order_by(CategoriaOficio.nombre.asc()).all()

    def create_categoria(self, *, admin: Usuario, nombre: str, descripcion: str | None, activa: bool, ip: str | None = None):
        nombre = nombre.strip()
        exists = self.db.query(CategoriaOficio).filter(func.lower(CategoriaOficio.nombre) == nombre.lower()).first()
        if exists:
            raise HTTPException(status_code=400, detail="La categor?a ya existe")
        cat = CategoriaOficio(nombre=nombre, descripcion=(descripcion or None), activa=activa)
        self.db.add(cat)
        self.db.commit()
        self.db.refresh(cat)
        self.audit(admin=admin, accion="categoria.crear", entidad="categoria_oficio", entidad_id=cat.id_categoria, detalle={"nombre": nombre}, ip=ip)
        return cat

    def update_categoria(self, *, admin: Usuario, categoria_id: int, nombre: str | None, descripcion: str | None, activa: bool | None, ip: str | None = None):
        cat = self.db.query(CategoriaOficio).filter(CategoriaOficio.id_categoria == categoria_id).first()
        if not cat:
            raise HTTPException(status_code=404, detail="Categor?a no encontrada")
        if nombre is not None:
            cat.nombre = nombre.strip()
        if descripcion is not None:
            cat.descripcion = descripcion
        if activa is not None:
            cat.activa = activa
        self.db.commit()
        self.db.refresh(cat)
        self.audit(admin=admin, accion="categoria.actualizar", entidad="categoria_oficio", entidad_id=categoria_id, ip=ip)
        return cat

    def delete_categoria(self, *, admin: Usuario, categoria_id: int, ip: str | None = None):
        cat = self.db.query(CategoriaOficio).filter(CategoriaOficio.id_categoria == categoria_id).first()
        if not cat:
            raise HTTPException(status_code=404, detail="Categor?a no encontrada")
        self.db.delete(cat)
        self.db.commit()
        self.audit(admin=admin, accion="categoria.eliminar", entidad="categoria_oficio", entidad_id=categoria_id, ip=ip)

    # ---------------- auditor?a ----------------
    def list_audit(self, *, skip: int = 0, limit: int = 100):
        query = self.db.query(AdminAuditLog)
        total = query.count()
        items = query.order_by(AdminAuditLog.created_at.desc()).offset(skip).limit(limit).all()
        return total, items
