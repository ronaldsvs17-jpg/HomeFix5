"""Modelo ORM: postulados (postulacion de un usuario a un turno)."""
from sqlalchemy import Column, BigInteger, Date, DateTime, ForeignKey, Enum as SqlEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.connection import Base
from app.models.postulacion_turno import EstadoPostulacion


class Postulados(Base):
    __tablename__ = "postulados"

    id_postulado = Column(BigInteger, primary_key=True)
    estado_postulacion = Column(SqlEnum(EstadoPostulacion, name="estado_postulacion_enum", values_callable=lambda enum_cls: [e.value for e in enum_cls]), nullable=False)
    fecha_postulacion = Column(Date, nullable=False)
    fecha_creacion = Column(DateTime(timezone=True), server_default=func.now())
    id_postulacion_turno = Column(BigInteger, ForeignKey("postulacion_turno.id_postulacion_turno"), nullable=False)
    id_usuario = Column(BigInteger, ForeignKey("usuario.id_usuario", ondelete="CASCADE"), nullable=False)

    turno = relationship("PostulacionTurno", back_populates="postulados")
    usuario = relationship("Usuario", back_populates="postulaciones")
    contratacion = relationship("Contratacion", back_populates="postulado", uselist=False)
