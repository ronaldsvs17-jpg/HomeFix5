from datetime import date, datetime, time
from decimal import Decimal
from typing import Optional

from pydantic import BaseModel, ConfigDict

from app.models.contratacion import EstadoContratacion
from app.models.postulacion_turno import EstadoPostulacion


class PostulacionRecibidaResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id_postulado: int
    estado_postulacion: EstadoPostulacion
    estado_contratacion: Optional[EstadoContratacion] = None
    fecha_postulacion: date
    id_postulacion_turno: int
    nombre_trabajador: str
    tipo_labor: str
    fecha_contratacion: date
    hora_inicio: time
    hora_fin: time
    valor_servicio_hora: Decimal
    fecha_creacion: datetime
