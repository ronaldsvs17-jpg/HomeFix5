"""Modelo ORM: certificado (documentos de un usuario)."""
from sqlalchemy import Column, BigInteger, String, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.connection import Base


class Certificado(Base):
    __tablename__ = "certificado"

    id_certificado = Column(BigInteger, primary_key=True)
    url_certificado = Column(String(255), nullable=False)
    fecha_creacion = Column(DateTime(timezone=True), server_default=func.now())
    fecha_actualizacion = Column(DateTime(timezone=True), server_default=func.now())
    id_usuario = Column(BigInteger, ForeignKey("usuario.id_usuario", ondelete="CASCADE"), nullable=False)

    usuario = relationship("Usuario", back_populates="certificados")
