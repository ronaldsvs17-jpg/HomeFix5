"""Manejo de sesiones de base de datos por request (dependency injection de FastAPI)."""
from typing import Generator

from sqlalchemy.orm import sessionmaker, Session

from app.database.connection import engine

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
