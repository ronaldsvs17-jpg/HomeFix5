"""Modelo ORM: hoja_vida (perfil profesional de un usuario)."""
from sqlalchemy import Column, BigInteger, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.connection import Base


class HojaVida(Base):
    __tablename__ = "hoja_vida"

    id_hoja_vida = Column(BigInteger, primary_key=True)
    url_foto_perfil = Column(String(255), nullable=False)
    fecha_creacion = Column(DateTime(timezone=True), server_default=func.now())
    fecha_actualizacion = Column(DateTime(timezone=True), server_default=func.now())
    id_usuario = Column(BigInteger, ForeignKey("usuario.id_usuario", ondelete="CASCADE"), nullable=False)

    usuario = relationship("Usuario", back_populates="hoja_vida")
    experiencias = relationship("ExperienciaLaboral", back_populates="hoja_vida", cascade="all, delete-orphan")
    estudios = relationship("Estudios", back_populates="hoja_vida", cascade="all, delete-orphan")
