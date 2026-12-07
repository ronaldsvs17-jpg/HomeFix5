"""Schemas para la gestión del estado de postulación/contratación.

El estado visible de 5 pasos (Pendiente, En proceso, Contratado, Finalizado,
Cancelado) se guarda en la tabla ``contratacion`` (que ya soporta esos valores
en su enum). El campo legado ``Postulados.estado_postulacion`` se mantiene
sincronizado con PENDIENTE / ACEPTADA / RECHAZADA para no romper el código
existente.
"""
from datetime import date, datetime, time
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from app.models.contratacion import EstadoContratacion
from app.models.postulacion_turno import EstadoPostulacion


class EstadoContratacionUpdate(BaseModel):
    estado: EstadoContratacion


class PostulacionEstadoResponse(BaseModel):
    ok: bool = True
    id_postulado: int
    estado_postulacion: EstadoPostulacion
    estado_contratacion: Optional[EstadoContratacion] = None


class MiPostulacionResponse(BaseModel):
    """Postulación del empleado con los datos de la oferta ya resueltos."""

    model_config = ConfigDict(from_attributes=True)

    id_postulado: int
    estado_postulacion: EstadoPostulacion
    estado_contratacion: Optional[EstadoContratacion] = None
    fecha_postulacion: date
    id_postulacion_turno: int
    id_usuario: int
    fecha_creacion: datetime
    tipo_labor: str
    especificacion_labor: Optional[str] = None
    fecha_turno: date
    hora_inicio: time
    hora_fin: time
    valor_servicio_hora: Decimal


class CalificacionCreate(BaseModel):
    numero_estrella: int = Field(ge=1, le=5)
    comentario: Optional[str] = Field(default=None, max_length=1000)


class CalificacionResponse(BaseModel):
    id_calificacion: int
    numero_estrella: int
    comentario: Optional[str] = None
    fecha_creacion: datetime
