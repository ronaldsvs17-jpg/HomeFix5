"""Modelo ORM: estudios (formacion academica de una hoja de vida)."""
from sqlalchemy import Column, BigInteger, String, Date, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.connection import Base


class Estudios(Base):
    __tablename__ = "estudios"

    id_estudio = Column(BigInteger, primary_key=True)
    nombre_estudio = Column(String(150), nullable=False)
    tipo_estudio = Column(String(150), nullable=False)
    nombre_institucion = Column(String(150), nullable=False)
    fecha_inicio_e = Column(Date, nullable=False)
    fecha_fin_e = Column(Date, nullable=True)
    url_certificado = Column(String(255), nullable=False)
    fecha_creacion = Column(DateTime(timezone=True), server_default=func.now())
    fecha_actualizacion = Column(DateTime(timezone=True), server_default=func.now())
    id_ubicacion = Column(BigInteger, ForeignKey("ubicacion.id_ubicacion"), nullable=False)
    id_hoja_vida = Column(BigInteger, ForeignKey("hoja_vida.id_hoja_vida"), nullable=False)

    ubicacion = relationship("Ubicacion", back_populates="estudios")
    hoja_vida = relationship("HojaVida", back_populates="estudios")
