"""Schemas Pydantic para Postulados."""
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict

from app.models.postulacion_turno import EstadoPostulacion


class PostuladosCreate(BaseModel):
    id_postulacion_turno: int


class PostuladosResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id_postulado: int
    estado_postulacion: EstadoPostulacion
    fecha_postulacion: date
    id_postulacion_turno: int
    id_usuario: int
    fecha_creacion: datetime
