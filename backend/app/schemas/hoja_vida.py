"""Schemas Pydantic para HojaVida, ExperienciaLaboral y Estudios."""
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, ConfigDict, field_validator

from app.schemas.usuario import UbicacionCreate


class HojaVidaCreate(BaseModel):
    url_foto_perfil: str


class HojaVidaResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id_hoja_vida: int
    url_foto_perfil: str
    id_usuario: int
    fecha_creacion: datetime


class ExperienciaLaboralCreate(BaseModel):
    nombre_empresa: str
    cargo: str
    numero_contacto: str
    email_contacto: EmailStr
    fecha_inicio_ex: date
    fecha_fin_ex: Optional[date] = None
    url_certificado: str
    ubicacion: UbicacionCreate

    @field_validator("fecha_fin_ex")
    @classmethod
    def fecha_fin_posterior(cls, v, info):
        inicio = info.data.get("fecha_inicio_ex")
        if v and inicio and v <= inicio:
            raise ValueError("fecha_fin_ex debe ser posterior a fecha_inicio_ex")
        return v


class ExperienciaLaboralResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id_experiencia_laboral: int
    nombre_empresa: str
    cargo: str
    numero_contacto: str
    email_contacto: EmailStr
    fecha_inicio_ex: date
    fecha_fin_ex: Optional[date] = None
    url_certificado: str
    id_hoja_vida: int


class EstudiosCreate(BaseModel):
    nombre_estudio: str
    tipo_estudio: str
    nombre_institucion: str
    fecha_inicio_e: date
    fecha_fin_e: Optional[date] = None
    url_certificado: str
    ubicacion: UbicacionCreate

    @field_validator("fecha_fin_e")
    @classmethod
    def fecha_fin_posterior(cls, v, info):
        inicio = info.data.get("fecha_inicio_e")
        if v and inicio and v <= inicio:
            raise ValueError("fecha_fin_e debe ser posterior a fecha_inicio_e")
        return v


class EstudiosResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id_estudio: int
    nombre_estudio: str
    tipo_estudio: str
    nombre_institucion: str
    fecha_inicio_e: date
    fecha_fin_e: Optional[date] = None
    url_certificado: str
    id_hoja_vida: int
