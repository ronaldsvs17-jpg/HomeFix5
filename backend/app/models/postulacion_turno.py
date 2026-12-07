"""Modelo ORM: postulacion_turno (oferta de turno de trabajo publicada por una empresa)."""
import enum

from sqlalchemy import Column, BigInteger, String, Text, Date, Time, Numeric, DateTime, ForeignKey, Enum as SqlEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.connection import Base


class EstadoPostulacion(str, enum.Enum):
    PENDIENTE = "PENDIENTE"
    ACEPTADA = "ACEPTADA"
    RECHAZADA = "RECHAZADA"


class PostulacionTurno(Base):
    __tablename__ = "postulacion_turno"

    id_postulacion_turno = Column(BigInteger, primary_key=True)
    estado_postulacion = Column(SqlEnum(EstadoPostulacion, name="estado_postulacion_enum", values_callable=lambda enum_cls: [e.value for e in enum_cls]), nullable=False)
    fecha_inicio_postulacion = Column(Date, nullable=False)
    fecha_cierre_postulacion = Column(Date, nullable=False)
    fecha_contratacion = Column(Date, nullable=False)
    hora_inicio = Column(Time, nullable=False)
    hora_fin = Column(Time, nullable=False)
    tipo_labor = Column(String(255), nullable=False)
    especificacion_labor = Column(Text, nullable=True)
    valor_servicio_hora = Column(Numeric(10, 2), nullable=False)
    fecha_creacion = Column(DateTime(timezone=True), server_default=func.now())
    fecha_actualizacion = Column(DateTime(timezone=True), server_default=func.now())
    id_usuario = Column(BigInteger, ForeignKey("usuario.id_usuario", ondelete="CASCADE"), nullable=False)
    id_empresa = Column(BigInteger, ForeignKey("empresa.id_empresa"), nullable=False)

    usuario = relationship("Usuario", back_populates="turnos_publicados")
    empresa = relationship("Empresa", back_populates="turnos")
    postulados = relationship("Postulados", back_populates="turno", cascade="all, delete-orphan")
