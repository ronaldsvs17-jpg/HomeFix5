"""Modelo ORM: calificacion (calificacion de 1 a 5 estrellas sobre una contratacion)."""
import enum

from sqlalchemy import Column, BigInteger, Text, DateTime, ForeignKey, Enum as SqlEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.connection import Base


class NumeroEstrella(str, enum.Enum):
    UNO = "1"
    DOS = "2"
    TRES = "3"
    CUATRO = "4"
    CINCO = "5"


class Calificacion(Base):
    __tablename__ = "calificacion"

    id_calificacion = Column(BigInteger, primary_key=True)
    numero_estrella = Column(SqlEnum(NumeroEstrella, name="numero_estrella_enum", values_callable=lambda enum_cls: [e.value for e in enum_cls]), nullable=False)
    comentario = Column(Text, nullable=True)
    fecha_creacion = Column(DateTime(timezone=True), server_default=func.now())
    id_contratacion = Column(BigInteger, ForeignKey("contratacion.id_contratacion"), nullable=False)

    contratacion = relationship("Contratacion", back_populates="calificaciones")
