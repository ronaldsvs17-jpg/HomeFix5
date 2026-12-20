"""
Punto de entrada de la API de HomeFix.

El esquema lo definen los modelos SQLAlchemy. Si AUTO_CREATE_TABLES está
activo, al arrancar se crean las tablas que falten (útil en una base nueva
de Railway); `create_all` nunca borra ni modifica tablas existentes.
"""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import inspect, text

from app.core.config import settings
from app.database.connection import engine, Base
from app.models.contratacion import EstadoContratacion
from app.models.calificacion import NumeroEstrella
from app.models.postulacion_turno import EstadoPostulacion

from app.routers import auth, usuarios, empresas, postulaciones, admin

# Se importan todos los modelos para que SQLAlchemy pueda resolver los
# relationship() que se referencian por nombre de clase (ej. "Certificado").
from app.models import (  # noqa: F401
    usuario,
    ubicacion,
    certificado,
    empresa,
    hoja_vida,
    experiencia_laboral,
    estudios,
    postulacion_turno,
    postulados,
    contratacion,
    calificacion,
    verificacion_pendiente,
    admin_audit_log,
    login_attempt,
    reporte,
    categoria_oficio,
)

app = FastAPI(title="HomeFix API", version="1.0.0", openapi_url="/api/v1/openapi.json")

cors_origins = settings.cors_origins_list
allow_all_origins = "*" in cors_origins

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if allow_all_origins else cors_origins,
    # Con "*" no se pueden usar credenciales por cookie; el JWT viaja en el
    # header Authorization, así que no hace falta allow_credentials aquí.
    allow_credentials=not allow_all_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def ensure_database_schema():
    """
    Crea las tablas que falten (incluida verificacion_pendiente).

    Esto permite desplegar en Railway con una base de datos nueva sin tener
    que ejecutar un .sql manualmente. `create_all` solo crea lo que no existe:
    nunca borra ni modifica tablas ya creadas.
    """
    if not settings.AUTO_CREATE_TABLES:
        return
    try:
        Base.metadata.create_all(bind=engine)
        _ensure_enum_values()
        _ensure_optional_columns()
        print("[startup] Esquema de base de datos verificado/creado.")
    except Exception as e:
        # No bloquear el arranque; el endpoint /health/db mostrara el error.
        print(f"[startup] No se pudo asegurar el esquema de base de datos: {e}")


def _ensure_enum_values() -> None:
    """Agrega valores faltantes a los enums de PostgreSQL.

    `create_all` no modifica tipos existentes. Si la tabla `contratacion` se
    creó antes de añadir PENDIENTE/SUSPENDIDO, el cambio de estado fallaría.
    `ADD VALUE IF NOT EXISTS` es idempotente y seguro de ejecutar al arrancar.
    """
    if not settings.DATABASE_URL.startswith("postgresql"):
        return

    enums = {
        "estado_contratacion_enum": [e.value for e in EstadoContratacion],
        "numero_estrella_enum": [e.value for e in NumeroEstrella],
        "estado_postulacion_enum": [e.value for e in EstadoPostulacion],
    }
    with engine.execution_options(isolation_level="AUTOCOMMIT").connect() as conn:
        for type_name, values in enums.items():
            exists = conn.exec_driver_sql(
                "SELECT 1 FROM pg_type WHERE typname = %s", (type_name,)
            ).first()
            if not exists:
                continue
            for value in values:
                safe = value.replace("'", "''")
                conn.exec_driver_sql(
                    f'ALTER TYPE "{type_name}" ADD VALUE IF NOT EXISTS \'{safe}\''
                )


def _ensure_optional_columns() -> None:
    """Ajustes idempotentes para DB existentes (create_all no agrega columnas)."""
    if not settings.DATABASE_URL.startswith("postgresql"):
        return
    stmts = [
        "ALTER TABLE usuario ADD COLUMN IF NOT EXISTS verificado BOOLEAN NOT NULL DEFAULT FALSE",
    ]
    with engine.begin() as conn:
        for stmt in stmts:
            try:
                conn.exec_driver_sql(stmt)
            except Exception:
                pass


@app.get("/", tags=["Sistema"])
def root():
    return {"message": "HomeFix API funcionando correctamente"}


@app.get("/health/db", tags=["Sistema"])
def database_health():
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1")).fetchone()
        # Además de la conexión, comprobar que el esquema exista: en una base
        # nueva de Railway esto detecta que create_all no se ejecutó.
        tables = set(inspect(engine).get_table_names())
        if "usuario" not in tables:
            raise HTTPException(
                status_code=503,
                detail="Base de datos conectada pero sin esquema (falta la tabla 'usuario').",
            )
        return {"status": "success", "database": "connected", "message": "Conexion a PostgreSQL exitosa"}
    except HTTPException:
        raise
    except Exception as e:
        # 503 hace que Railway marque el despliegue como fallido si la BD no responde.
        raise HTTPException(
            status_code=503,
            detail=f"Base de datos no disponible: {e}",
        )


app.include_router(auth.router, prefix="/api/v1")
app.include_router(usuarios.router, prefix="/api/v1")
app.include_router(empresas.router, prefix="/api/v1")
app.include_router(postulaciones.router, prefix="/api/v1")
app.include_router(admin.router, prefix="/api/v1")
