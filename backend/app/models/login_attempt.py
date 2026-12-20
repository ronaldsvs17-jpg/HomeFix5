"""Modelo ORM: control de intentos de login para bloqueo temporal."""
from sqlalchemy import Column, BigInteger, String, DateTime, Integer
from sqlalchemy.sql import func

from app.database.connection import Base


class LoginAttempt(Base):
    __tablename__ = "login_attempt"

    id = Column(BigInteger, primary_key=True)
    scope = Column(String(30), nullable=False, index=True)  # admin / public
    email = Column(String(150), nullable=False, index=True)
    ip_address = Column(String(64), nullable=True)
    failed_count = Column(Integer, nullable=False, default=0)
    window_started_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    blocked_until = Column(DateTime(timezone=True), nullable=True)
    last_failed_at = Column(DateTime(timezone=True), nullable=True)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)
