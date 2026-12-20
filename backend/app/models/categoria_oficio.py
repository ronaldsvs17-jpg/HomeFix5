"""Modelo ORM: categor?as de oficios (administrables)."""
from sqlalchemy import Column, BigInteger, String, Boolean, DateTime, Text
from sqlalchemy.sql import func

from app.database.connection import Base


class CategoriaOficio(Base):
    __tablename__ = "categoria_oficio"

    id_categoria = Column(BigInteger, primary_key=True)
    nombre = Column(String(120), unique=True, nullable=False, index=True)
    descripcion = Column(Text, nullable=True)
    activa = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
