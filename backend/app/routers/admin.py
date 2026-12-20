"""Endpoints de administraci?n (solo rol ADMINISTRADOR)."""
from fastapi import APIRouter, Depends, Request, Query
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.core.dependencies import get_current_admin
from app.services.admin_service import AdminService
from app.schemas.admin import (
    AdminLoginRequest, AdminTokenResponse, AdminCreateRequest,
    AdminUserOut, AdminUserListOut, UserStatusUpdate,
    OfertaModerationOut, ReporteOut, ReporteEstadoUpdate,
    CategoriaCreate, CategoriaUpdate, CategoriaOut,
    AuditOut, DashboardMetrics,
)

router = APIRouter(prefix="/admin", tags=["Admin"])


def _ip(request: Request) -> str | None:
    return request.client.host if request.client else None


@router.post("/login", response_model=AdminTokenResponse)
def admin_login(data: AdminLoginRequest, request: Request, db: Session = Depends(get_db)):
    token = AdminService(db).login_admin(email=str(data.email), password=data.password, ip=_ip(request))
    return AdminTokenResponse(access_token=token)


@router.get("/me", response_model=AdminUserOut)
def admin_me(admin=Depends(get_current_admin)):
    return admin


@router.get("/metrics", response_model=DashboardMetrics)
def metrics(db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    return AdminService(db).metrics()


@router.get("/users", response_model=AdminUserListOut)
def list_users(
    q: str | None = None,
    rol: str | None = None,
    estado: str | None = None,
    skip: int = 0,
    limit: int = Query(50, le=200),
    db: Session = Depends(get_db),
    admin=Depends(get_current_admin),
):
    total, items = AdminService(db).list_users(q=q, rol=rol, estado=estado, skip=skip, limit=limit)
    return {"total": total, "items": items}


@router.patch("/users/{user_id}/status", response_model=AdminUserOut)
def set_user_status(user_id: int, data: UserStatusUpdate, request: Request, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    return AdminService(db).set_user_status(admin=admin, user_id=user_id, estado=data.estado_cuenta_interno, ip=_ip(request))


@router.patch("/users/{user_id}/verify", response_model=AdminUserOut)
def verify_user(user_id: int, request: Request, db: Session = Depends(get_db), admin=Depends(get_current_admin), verified: bool = True):
    return AdminService(db).verify_user(admin=admin, user_id=user_id, verified=verified, ip=_ip(request))


@router.delete("/users/{user_id}")
def delete_user(user_id: int, request: Request, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    AdminService(db).delete_user(admin=admin, user_id=user_id, ip=_ip(request))
    return {"ok": True}


@router.get("/admins", response_model=list[AdminUserOut])
def list_admins(db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    return AdminService(db).list_admins()


@router.post("/admins", response_model=AdminUserOut, status_code=201)
def create_admin(data: AdminCreateRequest, request: Request, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    return AdminService(db).create_admin(admin=admin, data=data, ip=_ip(request))


@router.get("/ofertas", response_model=dict)
def list_ofertas(q: str | None = None, skip: int = 0, limit: int = Query(50, le=200), db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    total, items = AdminService(db).list_ofertas(q=q, skip=skip, limit=limit)
    return {"total": total, "items": [OfertaModerationOut.model_validate(i).model_dump() for i in items]}


@router.patch("/ofertas/{oferta_id}/estado", response_model=OfertaModerationOut)
def moderate_oferta(oferta_id: int, estado: str = Query(..., pattern="^(PENDIENTE|ACEPTADA|RECHAZADA)$"), request: Request = None, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    return AdminService(db).set_oferta_estado(admin=admin, oferta_id=oferta_id, estado=estado, ip=_ip(request) if request else None)


@router.delete("/ofertas/{oferta_id}")
def delete_oferta(oferta_id: int, request: Request, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    AdminService(db).delete_oferta(admin=admin, oferta_id=oferta_id, ip=_ip(request))
    return {"ok": True}


@router.get("/reportes", response_model=dict)
def list_reportes(estado: str | None = None, skip: int = 0, limit: int = Query(50, le=200), db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    total, items = AdminService(db).list_reportes(estado=estado, skip=skip, limit=limit)
    return {"total": total, "items": [ReporteOut.model_validate(i).model_dump() for i in items]}


@router.patch("/reportes/{reporte_id}", response_model=ReporteOut)
def update_reporte(reporte_id: int, data: ReporteEstadoUpdate, request: Request, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    return AdminService(db).set_reporte_estado(admin=admin, reporte_id=reporte_id, estado=data.estado, resolucion=data.resolucion, ip=_ip(request))


@router.get("/categorias", response_model=list[CategoriaOut])
def list_categorias(db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    return AdminService(db).list_categorias()


@router.post("/categorias", response_model=CategoriaOut, status_code=201)
def create_categoria(data: CategoriaCreate, request: Request, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    return AdminService(db).create_categoria(admin=admin, nombre=data.nombre, descripcion=data.descripcion, activa=data.activa, ip=_ip(request))


@router.patch("/categorias/{categoria_id}", response_model=CategoriaOut)
def update_categoria(categoria_id: int, data: CategoriaUpdate, request: Request, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    return AdminService(db).update_categoria(admin=admin, categoria_id=categoria_id, nombre=data.nombre, descripcion=data.descripcion, activa=data.activa, ip=_ip(request))


@router.delete("/categorias/{categoria_id}")
def delete_categoria(categoria_id: int, request: Request, db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    AdminService(db).delete_categoria(admin=admin, categoria_id=categoria_id, ip=_ip(request))
    return {"ok": True}


@router.get("/audit", response_model=dict)
def list_audit(skip: int = 0, limit: int = Query(100, le=500), db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    total, items = AdminService(db).list_audit(skip=skip, limit=limit)
    return {"total": total, "items": [AuditOut.model_validate(i).model_dump() for i in items]}

@router.get("/audit/export")
def export_audit(db: Session = Depends(get_db), admin=Depends(get_current_admin)):
    import csv, io
    from fastapi.responses import StreamingResponse
    total, items = AdminService(db).list_audit(skip=0, limit=5000)
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["id_audit","created_at","admin_id","admin_email","accion","entidad","entidad_id","ip_address","detalle"])
    for i in items:
        writer.writerow([i.id_audit, i.created_at, i.admin_id, i.admin_email, i.accion, i.entidad, i.entidad_id, i.ip_address, (i.detalle or '').replace('\n',' ')])
    output.seek(0)
    headers = {"Content-Disposition": "attachment; filename=homefix_auditoria.csv"}
    return StreamingResponse(iter([output.getvalue()]), media_type="text/csv", headers=headers)
