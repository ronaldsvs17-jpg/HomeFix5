"""Modelo ORM: experiencia_laboral (historial laboral de una hoja de vida)."""
from sqlalchemy import Column, BigInteger, String, Date, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.connection import Base


class ExperienciaLaboral(Base):
    __tablename__ = "experiencia_laboral"

    id_experiencia_laboral = Column(BigInteger, primary_key=True)
    nombre_empresa = Column(String(150), nullable=False)
    cargo = Column(String(100), nullable=False)
    numero_contacto = Column(String(20), nullable=False)
    email_contacto = Column(String(150), nullable=False)
    fecha_inicio_ex = Column(Date, nullable=False)
    fecha_fin_ex = Column(Date, nullable=True)
    url_certificado = Column(String(255), nullable=False)
    fecha_creacion = Column(DateTime(timezone=True), server_default=func.now())
    fecha_actualizacion = Column(DateTime(timezone=True), server_default=func.now())
    id_ubicacion = Column(BigInteger, ForeignKey("ubicacion.id_ubicacion"), nullable=False)
    id_hoja_vida = Column(BigInteger, ForeignKey("hoja_vida.id_hoja_vida"), nullable=False)

    ubicacion = relationship("Ubicacion", back_populates="experiencias")
    hoja_vida = relationship("HojaVida", back_populates="experiencias")
