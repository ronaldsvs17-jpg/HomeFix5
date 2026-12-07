"""
Motor de conexión a PostgreSQL (SQLAlchemy + driver psycopg3).

El esquema se define con los modelos ORM de `app.models`. La creación
automática de tablas faltantes se controla con `AUTO_CREATE_TABLES` en el
arranque (ver `app.main`).
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base

from app.core.config import settings

engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,
)

Base = declarative_base()
