"""Modelo ORM: reportes de usuarios/ofertas."""
import enum

from sqlalchemy import Column, BigInteger, String, DateTime, Text, ForeignKey, Enum as SqlEnum
from sqlalchemy.sql import func

from app.database.connection import Base


class TipoReporte(str, enum.Enum):
    USUARIO = "USUARIO"
    OFERTA = "OFERTA"
    MENSAJE = "MENSAJE"


class EstadoReporte(str, enum.Enum):
    ABIERTO = "ABIERTO"
    EN_REVISION = "EN_REVISION"
    RESUELTO = "RESUELTO"
    DESCARTADO = "DESCARTADO"


class Reporte(Base):
    __tablename__ = "reporte"

    id_reporte = Column(BigInteger, primary_key=True)
    tipo = Column(SqlEnum(TipoReporte, name="tipo_reporte_enum", values_callable=lambda e: [x.value for x in e]), nullable=False)
    estado = Column(SqlEnum(EstadoReporte, name="estado_reporte_enum", values_callable=lambda e: [x.value for x in e]), nullable=False, default=EstadoReporte.ABIERTO)
    motivo = Column(String(255), nullable=False)
    descripcion = Column(Text, nullable=True)
    id_reportante = Column(BigInteger, ForeignKey("usuario.id_usuario", ondelete="SET NULL"), nullable=True)
    id_usuario_reportado = Column(BigInteger, ForeignKey("usuario.id_usuario", ondelete="SET NULL"), nullable=True)
    id_postulacion_turno = Column(BigInteger, ForeignKey("postulacion_turno.id_postulacion_turno", ondelete="SET NULL"), nullable=True)
    id_mensaje = Column(BigInteger, nullable=True)
    resolucion = Column(Text, nullable=True)
    resuelto_por = Column(BigInteger, ForeignKey("usuario.id_usuario", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
