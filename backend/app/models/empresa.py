"""Modelo ORM: empresa (creada por un usuario con rol EMPLEADO/CONTRATISTA que publica turnos)."""
from sqlalchemy import Column, BigInteger, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.connection import Base


class Empresa(Base):
    __tablename__ = "empresa"

    id_empresa = Column(BigInteger, primary_key=True)
    nombre_empresa = Column(String(150), nullable=False)
    nit_empresa = Column(String(50), unique=True, nullable=False)
    telefono_empresa = Column(String(20), nullable=False)
    email_empresa = Column(String(150), nullable=False)
    fecha_creacion = Column(DateTime(timezone=True), server_default=func.now())
    fecha_actualizacion = Column(DateTime(timezone=True), server_default=func.now())
    id_ubicacion = Column(BigInteger, ForeignKey("ubicacion.id_ubicacion", ondelete="CASCADE"), nullable=False)
    id_usuario = Column(BigInteger, ForeignKey("usuario.id_usuario", ondelete="CASCADE"), nullable=False)

    usuario = relationship("Usuario", back_populates="empresas")
    ubicacion = relationship("Ubicacion", back_populates="empresas")
    turnos = relationship("PostulacionTurno", back_populates="empresa")
