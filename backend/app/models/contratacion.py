"""Modelo ORM: contratacion (se crea cuando una postulacion es aceptada)."""
import enum

from sqlalchemy import Column, BigInteger, DateTime, ForeignKey, Enum as SqlEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.connection import Base


class EstadoContratacion(str, enum.Enum):
    CONTRATADO = "CONTRATADO"
    EN_PROCESO = "EN_PROCESO"
    FINALIZADO = "FINALIZADO"
    CANCELADO = "CANCELADO"
    # Compatibilidad con datos antiguos
    PENDIENTE = "PENDIENTE"
    SUSPENDIDO = "SUSPENDIDO"


class Contratacion(Base):
    __tablename__ = "contratacion"

    id_contratacion = Column(BigInteger, primary_key=True)
    estado_contratacion = Column(SqlEnum(EstadoContratacion, name="estado_contratacion_enum", values_callable=lambda enum_cls: [e.value for e in enum_cls]), nullable=False)
    fecha_creacion = Column(DateTime(timezone=True), server_default=func.now())
    id_postulado = Column(BigInteger, ForeignKey("postulados.id_postulado"), nullable=False)

    postulado = relationship("Postulados", back_populates="contratacion")
    calificaciones = relationship("Calificacion", back_populates="contratacion", cascade="all, delete-orphan")
