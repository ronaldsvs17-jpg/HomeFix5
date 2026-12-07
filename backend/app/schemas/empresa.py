"""Schemas Pydantic para Empresa."""
from datetime import datetime

from pydantic import BaseModel, EmailStr, ConfigDict

from app.schemas.usuario import UbicacionCreate


class EmpresaCreate(BaseModel):
    nombre_empresa: str
    nit_empresa: str
    telefono_empresa: str
    email_empresa: EmailStr
    ubicacion: UbicacionCreate


class EmpresaResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id_empresa: int
    nombre_empresa: str
    nit_empresa: str
    telefono_empresa: str
    email_empresa: EmailStr
    id_ubicacion: int
    id_usuario: int
    fecha_creacion: datetime
