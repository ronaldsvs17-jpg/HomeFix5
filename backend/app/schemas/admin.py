"""Schemas para administración."""
from datetime import datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field

from app.models.usuario import TipoDocumento, Sexo, RolUsuario, EstadoCuentaInterno


class AdminLoginRequest(BaseModel):
    email: EmailStr
    password: str


class AdminTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    rol: str = "ADMINISTRADOR"


class AdminCreateRequest(BaseModel):
    tipo_documento: TipoDocumento = TipoDocumento.CC
    numero_documento: str = Field(min_length=5, max_length=25)
    nombre: str = Field(min_length=2, max_length=100)
    apellido: str = Field(min_length=2, max_length=100)
    fecha_nacimiento: str = "1990-01-01"
    sexo: Sexo = Sexo.OTRO
    telefono: str = Field(min_length=7, max_length=20)
    email: EmailStr
    password: str = Field(min_length=8)


class AdminUserOut(BaseModel):
    id_usuario: int
    nombre: str
    apellido: str
    email: EmailStr
    rol_usuario: RolUsuario
    estado_cuenta_interno: EstadoCuentaInterno
    telefono: str
    numero_documento: str
    fecha_creacion: Optional[datetime] = None

    model_config = {"from_attributes": True}


class AdminUserListOut(BaseModel):
    total: int
    items: list[AdminUserOut]


class UserStatusUpdate(BaseModel):
    estado_cuenta_interno: EstadoCuentaInterno


class OfertaModerationOut(BaseModel):
    id_postulacion_turno: int
    tipo_labor: str
    especificacion_labor: Optional[str] = None
    estado_postulacion: str
    id_usuario: int
    id_empresa: int
    fecha_creacion: Optional[datetime] = None

    model_config = {"from_attributes": True}


class ReporteOut(BaseModel):
    id_reporte: int
    tipo: str
    estado: str
    motivo: str
    descripcion: Optional[str] = None
    id_reportante: Optional[int] = None
    id_usuario_reportado: Optional[int] = None
    id_postulacion_turno: Optional[int] = None
    resolucion: Optional[str] = None
    resuelto_por: Optional[int] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class ReporteEstadoUpdate(BaseModel):
    estado: str
    resolucion: Optional[str] = None


class CategoriaCreate(BaseModel):
    nombre: str = Field(min_length=2, max_length=120)
    descripcion: Optional[str] = None
    activa: bool = True


class CategoriaUpdate(BaseModel):
    nombre: Optional[str] = Field(default=None, min_length=2, max_length=120)
    descripcion: Optional[str] = None
    activa: Optional[bool] = None


class CategoriaOut(BaseModel):
    id_categoria: int
    nombre: str
    descripcion: Optional[str] = None
    activa: bool
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class AuditOut(BaseModel):
    id_audit: int
    admin_id: Optional[int] = None
    admin_email: str
    accion: str
    entidad: Optional[str] = None
    entidad_id: Optional[str] = None
    detalle: Optional[str] = None
    ip_address: Optional[str] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class DashboardMetrics(BaseModel):
    total_usuarios: int
    total_empleadores: int
    total_empleados: int
    total_admins: int
    usuarios_desactivados: int
    total_ofertas: int
    total_postulaciones: int
    total_reportes_abiertos: int
