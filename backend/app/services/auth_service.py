"""
Servicio de autenticación: registro, login y verificación por correo.

Flujo de registro seguro:
  1. request_verification: genera un código de 6 dígitos, guarda su hash (y el
     hash de la contraseña) junto al payload en PostgreSQL, y envía el código
     únicamente por correo. Nunca se devuelve al cliente.
  2. verify_and_register: valida el código contra el hash en BD, crea la cuenta
     y elimina el registro pendiente.
"""
from __future__ import annotations

import json
import re
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
from fastapi import HTTPException, status

from app.models.usuario import RolUsuario
from app.models.verificacion_pendiente import VerificacionPendiente
from app.repositories.usuario_repository import UsuarioRepository
from app.repositories.empresa_repository import EmpresaRepository
from app.repositories.hoja_vida_repository import HojaVidaRepository
from app.schemas.usuario import UsuarioCreate, UsuarioResponse
from app.schemas.empresa import EmpresaCreate
from app.schemas.hoja_vida import HojaVidaCreate
from app.schemas.auth import (
    LoginRequest,
    TokenResponse,
    RequestVerificationResponse,
    VerifyAndRegisterRequest,
    VerifyAndRegisterResponse,
)
from app.core.security import (
    verify_password,
    create_access_token,
    hash_password,
)
from app.core.config import settings
from app.services.email_service import send_verification_code_email

# Intentos permitidos por código antes de invalidarlo.
MAX_VERIFY_ATTEMPTS = settings.VERIFICATION_CODE_MAX_ATTEMPTS


def _generate_verification_code() -> str:
    """Código numérico de 6 dígitos criptográficamente seguro."""
    return f"{secrets.randbelow(1_000_000):06d}"


def _as_utc(value: Optional[datetime]) -> Optional[datetime]:
    if value is None:
        return None
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value


def _cooldown_remaining(created_at: Optional[datetime]) -> int:
    """Segundos que faltan para poder reenviar el código (0 si ya se puede)."""
    created = _as_utc(created_at)
    if not created:
        return 0
    elapsed = (datetime.now(timezone.utc) - created).total_seconds()
    remaining = settings.VERIFICATION_RESEND_COOLDOWN_SECONDS - int(elapsed)
    return max(0, remaining)


class AuthService:
    def __init__(self, db: Session):
        self.db = db
        self.usuario_repo = UsuarioRepository(db)

    def register(
        self, data: UsuarioCreate, password_hash: Optional[str] = None
    ):
        if self.usuario_repo.get_by_email(data.email):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="El email ya esta registrado")
        if self.usuario_repo.get_by_documento(data.numero_documento):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="El documento ya esta registrado")

        try:
            usuario = self.usuario_repo.create(data, password_hash=password_hash)

            if data.rol_usuario == RolUsuario.CONTRATISTA:
                nit_provisional = f"PROV-{usuario.id_usuario:08d}"
                EmpresaRepository(self.db).create(
                    EmpresaCreate(
                        nombre_empresa=f"{data.nombre} {data.apellido}",
                        nit_empresa=nit_provisional,
                        telefono_empresa=data.telefono,
                        email_empresa=data.email,
                        ubicacion=data.ubicacion,
                    ),
                    id_usuario=usuario.id_usuario,
                )
            elif data.rol_usuario == RolUsuario.EMPLEADO:
                HojaVidaRepository(self.db).create(
                    HojaVidaCreate(url_foto_perfil="https://ejemplo.com/fotos/placeholder.jpg"),
                    id_usuario=usuario.id_usuario,
                )

            self.db.commit()
            self.db.refresh(usuario)
            return usuario
        except IntegrityError:
            self.db.rollback()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No se pudo completar el registro: el teléfono u otro dato único ya está en uso.",
            )
        except HTTPException:
            self.db.rollback()
            raise
        except Exception as e:
            self.db.rollback()
            import traceback
            traceback.print_exc()
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"No se pudo completar el registro: {e}",
            )

    def login(self, data: LoginRequest) -> TokenResponse:
        usuario = self.usuario_repo.get_by_email(str(data.email).strip().lower())
        if not usuario or not verify_password(data.password, usuario.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Correo o contrase?a incorrectos",
            )
        # Los administradores deben usar el acceso propio /admin/login.
        if usuario.rol_usuario == RolUsuario.ADMINISTRADOR:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Usa el acceso de administrador.",
            )

        token = create_access_token(
            subject=usuario.email,
            extra_claims={"rol": usuario.rol_usuario.value},
        )
        return TokenResponse(access_token=token)

    def request_verification(self, data: UsuarioCreate) -> RequestVerificationResponse:
        """
        Genera un código de 6 dígitos, lo guarda hasheado en PostgreSQL junto
        con el payload de registro, y envía el código únicamente por correo.
        """
        email_norm = str(data.email).strip().lower()

        if self.usuario_repo.get_by_email(email_norm):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El email ya esta registrado",
            )
        if self.usuario_repo.get_by_documento(data.numero_documento):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El documento ya esta registrado",
            )

        existing = (
            self.db.query(VerificacionPendiente)
            .filter(VerificacionPendiente.email == email_norm)
            .first()
        )
        if existing:
            remaining = _cooldown_remaining(existing.created_at)
            if remaining > 0:
                return RequestVerificationResponse(
                    ok=False,
                    message=(
                        "Ya enviamos un código a este correo. "
                        f"Espera {remaining} segundos antes de solicitar otro."
                    ),
                    retry_after_seconds=remaining,
                )
            self.db.delete(existing)
            self.db.flush()

        plain_code = _generate_verification_code()
        token_hash = hash_password(plain_code)
        expires_at = datetime.now(timezone.utc) + timedelta(
            minutes=settings.VERIFICATION_TOKEN_EXPIRE_MINUTES
        )

        # La contraseña nunca se guarda en claro en la tabla de pendientes:
        # se hashea aquí y el payload queda con un valor vacío.
        payload = data.model_dump(mode="json")
        # Valor de relleno que cumple la validación del schema; la contraseña
        # real viaja como hash en "__password_hash" y nunca en claro.
        payload["password"] = "Aa1!Pending0"
        payload["__password_hash"] = hash_password(data.password)
        payload_json = json.dumps(payload, ensure_ascii=False)

        pending = VerificacionPendiente(
            email=email_norm,
            token_hash=token_hash,
            payload_json=payload_json,
            expires_at=expires_at,
            attempts=0,
        )
        self.db.add(pending)
        self.db.commit()

        ok = send_verification_code_email(
            to_email=email_norm,
            code=plain_code,
            nombre=data.nombre or "",
        )
        if not ok:
            # Sin proveedor de correo configurado dejamos el pendiente y el
            # código aparece en los logs para pruebas locales.
            if not settings.email_configured:
                return RequestVerificationResponse(
                    ok=True,
                    message=(
                        "Correo no configurado: revisa los logs del servidor para ver el código de verificación. "
                        f"Caduca en {settings.VERIFICATION_TOKEN_EXPIRE_MINUTES} minutos."
                    ),
                    expires_in_minutes=settings.VERIFICATION_TOKEN_EXPIRE_MINUTES,
                )
            self.db.delete(pending)
            self.db.commit()
            return RequestVerificationResponse(
                ok=False,
                message="No se pudo enviar el código de verificación. Revisa la configuración de correo e intenta de nuevo.",
            )

        return RequestVerificationResponse(
            ok=True,
            message=(
                "Te enviamos un código de seguridad de 6 dígitos a tu correo. "
                "Revisa también la carpeta de spam. El código caduca en "
                f"{settings.VERIFICATION_TOKEN_EXPIRE_MINUTES} minutos."
            ),
            expires_in_minutes=settings.VERIFICATION_TOKEN_EXPIRE_MINUTES,
        )

    def resend_verification(self, email: str) -> RequestVerificationResponse:
        """Reenvía un código nuevo si hay un registro pendiente vigente."""
        email_norm = str(email).strip().lower()
        pending = (
            self.db.query(VerificacionPendiente)
            .filter(VerificacionPendiente.email == email_norm)
            .first()
        )
        if not pending:
            return RequestVerificationResponse(
                ok=False,
                message="No hay una verificación pendiente para este correo. Regístrate de nuevo.",
            )

        now = datetime.now(timezone.utc)
        expires = _as_utc(pending.expires_at)
        if expires and now > expires:
            self.db.delete(pending)
            self.db.commit()
            return RequestVerificationResponse(
                ok=False,
                message="El registro pendiente expiró. Regístrate de nuevo.",
            )

        remaining = _cooldown_remaining(pending.created_at)
        if remaining > 0:
            return RequestVerificationResponse(
                ok=False,
                message=f"Espera {remaining} segundos antes de reenviar el código.",
                retry_after_seconds=remaining,
            )

        try:
            payload_dict = json.loads(pending.payload_json)
            nombre = payload_dict.get("nombre", "")
        except Exception:
            nombre = ""

        plain_code = _generate_verification_code()
        pending.token_hash = hash_password(plain_code)
        pending.expires_at = now + timedelta(
            minutes=settings.VERIFICATION_TOKEN_EXPIRE_MINUTES
        )
        pending.created_at = now
        pending.attempts = 0
        self.db.commit()

        ok = send_verification_code_email(
            to_email=email_norm, code=plain_code, nombre=nombre
        )
        if not ok and settings.email_configured:
            return RequestVerificationResponse(
                ok=False,
                message="No se pudo reenviar el código. Intenta más tarde.",
            )
        return RequestVerificationResponse(
            ok=True,
            message="Te reenviamos un código de seguridad. Revisa tu correo (y spam).",
            expires_in_minutes=settings.VERIFICATION_TOKEN_EXPIRE_MINUTES,
        )

    def verify_and_register(self, data: VerifyAndRegisterRequest) -> VerifyAndRegisterResponse:
        """
        Valida el código de 6 dígitos (junto con el correo) y crea la cuenta.
        """
        code = str(data.code).strip()
        email_norm = str(data.email).strip().lower()
        if not re.fullmatch(r"\d{6}", code):
            return VerifyAndRegisterResponse(
                ok=False, message="El código debe tener 6 dígitos."
            )

        pending = (
            self.db.query(VerificacionPendiente)
            .filter(VerificacionPendiente.email == email_norm)
            .first()
        )
        if not pending:
            return VerifyAndRegisterResponse(
                ok=False,
                message="No hay una cuenta pendiente de validación para este correo. Regístrate de nuevo.",
            )

        now = datetime.now(timezone.utc)
        expires = _as_utc(pending.expires_at)
        if expires and now > expires:
            self.db.delete(pending)
            self.db.commit()
            return VerifyAndRegisterResponse(
                ok=False,
                message="El código de verificación expiró. Solicita uno nuevo.",
            )

        if pending.attempts >= MAX_VERIFY_ATTEMPTS:
            self.db.delete(pending)
            self.db.commit()
            return VerifyAndRegisterResponse(
                ok=False,
                message="Demasiados intentos fallidos. Solicita un código nuevo.",
            )

        if not verify_password(code, pending.token_hash):
            pending.attempts = (pending.attempts or 0) + 1
            self.db.commit()
            remaining = MAX_VERIFY_ATTEMPTS - pending.attempts
            if remaining <= 0:
                self.db.delete(pending)
                self.db.commit()
                return VerifyAndRegisterResponse(
                    ok=False,
                    message="Demasiados intentos fallidos. Solicita un código nuevo.",
                )
            return VerifyAndRegisterResponse(
                ok=False,
                message=f"El código no es correcto. Te quedan {remaining} intentos.",
            )

        return self._complete_registration(pending)

    def _complete_registration(self, pending: VerificacionPendiente) -> VerifyAndRegisterResponse:
        try:
            payload_dict = json.loads(pending.payload_json)
        except Exception:
            self.db.delete(pending)
            self.db.commit()
            return VerifyAndRegisterResponse(
                ok=False,
                message="Los datos del registro pendiente están corruptos. Regístrate de nuevo.",
            )

        stored_password_hash: Optional[str] = None
        if isinstance(payload_dict, dict) and "__password_hash" in payload_dict:
            stored_password_hash = payload_dict.pop("__password_hash")

        try:
            create_data = UsuarioCreate.model_validate(payload_dict)
        except Exception:
            self.db.delete(pending)
            self.db.commit()
            return VerifyAndRegisterResponse(
                ok=False,
                message="Los datos del registro pendiente están corruptos. Regístrate de nuevo.",
            )

        try:
            usuario = self.register(create_data, password_hash=stored_password_hash)
        except HTTPException as e:
            self.db.delete(pending)
            self.db.commit()
            return VerifyAndRegisterResponse(
                ok=False,
                message=e.detail if isinstance(e.detail, str) else "No se pudo crear la cuenta.",
            )

        self.db.delete(pending)
        self.db.commit()

        access_token = create_access_token(
            subject=usuario.email,
            extra_claims={"rol": usuario.rol_usuario.value},
        )

        return VerifyAndRegisterResponse(
            ok=True,
            message="Cuenta validada correctamente.",
            access_token=access_token,
            usuario=UsuarioResponse.model_validate(usuario),
        )
