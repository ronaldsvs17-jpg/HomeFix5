"""Schemas Pydantic para PostulacionTurno."""
from datetime import date, time, datetime
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, field_validator

from app.models.postulacion_turno import EstadoPostulacion


class PostulacionTurnoCreate(BaseModel):
    fecha_inicio_postulacion: date
    fecha_cierre_postulacion: date
    fecha_contratacion: date
    hora_inicio: time
    hora_fin: time
    tipo_labor: str
    especificacion_labor: Optional[str] = None
    valor_servicio_hora: Decimal
    id_empresa: int

    @field_validator("valor_servicio_hora")
    @classmethod
    def valor_minimo(cls, v: Decimal) -> Decimal:
        if v < 10000:
            raise ValueError("valor_servicio_hora debe ser al menos 10000")
        return v


class PostulacionTurnoResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id_postulacion_turno: int
    estado_postulacion: EstadoPostulacion
    fecha_inicio_postulacion: date
    fecha_cierre_postulacion: date
    fecha_contratacion: date
    hora_inicio: time
    hora_fin: time
    tipo_labor: str
    especificacion_labor: Optional[str] = None
    valor_servicio_hora: Decimal
    id_usuario: int
    id_empresa: int
    fecha_creacion: datetime
    fecha_actualizacion: datetime
