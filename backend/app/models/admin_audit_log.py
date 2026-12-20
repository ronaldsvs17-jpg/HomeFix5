"""Modelo ORM: auditoría de acciones administrativas."""
from sqlalchemy import Column, BigInteger, String, DateTime, Text, ForeignKey
from sqlalchemy.sql import func

from app.database.connection import Base


class AdminAuditLog(Base):
    __tablename__ = "admin_audit_log"

    id_audit = Column(BigInteger, primary_key=True)
    admin_id = Column(BigInteger, ForeignKey("usuario.id_usuario", ondelete="SET NULL"), nullable=True, index=True)
    admin_email = Column(String(150), nullable=False)
    accion = Column(String(100), nullable=False)
    entidad = Column(String(100), nullable=True)
    entidad_id = Column(String(100), nullable=True)
    detalle = Column(Text, nullable=True)
    ip_address = Column(String(64), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
