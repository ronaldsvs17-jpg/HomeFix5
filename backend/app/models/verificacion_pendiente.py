"""Modelo ORM: verificaciones de correo pendientes de registro."""
from sqlalchemy import Column, BigInteger, String, DateTime, Integer, Text
from sqlalchemy.sql import func

from app.database.connection import Base


class VerificacionPendiente(Base):
    """
    Almacena registros pendientes de verificación por correo.
    El token se guarda solo como hash; el código en claro solo se envía por email.
    """
    __tablename__ = "verificacion_pendiente"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    email = Column(String(150), unique=True, nullable=False, index=True)
    token_hash = Column(String(255), nullable=False)
    # JSON con el payload de registro (UsuarioCreate serializado)
    payload_json = Column(Text, nullable=False)
    expires_at = Column(DateTime(timezone=True), nullable=False)
    attempts = Column(Integer, nullable=False, default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
