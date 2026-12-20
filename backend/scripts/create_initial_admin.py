"""Crea el primer administrador de HomeFix.

Uso (desde backend/):
  set INITIAL_ADMIN_EMAIL=admin@homefix.com
  set INITIAL_ADMIN_PASSWORD=UnaClaveSegura123!
  python scripts/create_initial_admin.py

Tambi?n acepta argumentos:
  python scripts/create_initial_admin.py --email admin@homefix.com --password UnaClaveSegura123!

No hardcodea credenciales. Requiere DATABASE_URL en el entorno o en backend/.env.
"""
from __future__ import annotations

import argparse
import os
import sys
from datetime import date
from pathlib import Path

# Permite ejecutar como: python scripts/create_initial_admin.py
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import settings  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.database.connection import Base, engine  # noqa: E402
from app.database.session import SessionLocal  # noqa: E402
from app.models.usuario import Usuario, RolUsuario, EstadoCuentaInterno, TipoDocumento, Sexo  # noqa: E402
# Importar modelos para que create_all conozca el esquema completo
from app.models import (  # noqa: E402,F401
    usuario, ubicacion, certificado, empresa, hoja_vida, experiencia_laboral,
    estudios, postulacion_turno, postulados, contratacion, calificacion,
    verificacion_pendiente, admin_audit_log, login_attempt, reporte, categoria_oficio,
)


def main() -> int:
    parser = argparse.ArgumentParser(description="Crear el primer admin de HomeFix")
    parser.add_argument("--email", default=os.getenv("INITIAL_ADMIN_EMAIL") or settings.INITIAL_ADMIN_EMAIL)
    parser.add_argument("--password", default=os.getenv("INITIAL_ADMIN_PASSWORD") or settings.INITIAL_ADMIN_PASSWORD)
    parser.add_argument("--nombre", default=os.getenv("INITIAL_ADMIN_NOMBRE") or settings.INITIAL_ADMIN_NOMBRE)
    parser.add_argument("--apellido", default=os.getenv("INITIAL_ADMIN_APELLIDO") or settings.INITIAL_ADMIN_APELLIDO)
    parser.add_argument("--documento", default=os.getenv("INITIAL_ADMIN_NUMERO_DOCUMENTO") or settings.INITIAL_ADMIN_NUMERO_DOCUMENTO)
    parser.add_argument("--telefono", default=os.getenv("INITIAL_ADMIN_TELEFONO") or settings.INITIAL_ADMIN_TELEFONO)
    args = parser.parse_args()

    if not args.email or not args.password:
        print("ERROR: Debes indicar email y password por argumentos o variables de entorno.")
        print("  INITIAL_ADMIN_EMAIL=... INITIAL_ADMIN_PASSWORD=... python scripts/create_initial_admin.py")
        return 1

    email = args.email.strip().lower()
    if len(args.password) < 8:
        print("ERROR: La contrase?a debe tener al menos 8 caracteres.")
        return 1

    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        existing = db.query(Usuario).filter(Usuario.email == email).first()
        if existing:
            if existing.rol_usuario == RolUsuario.ADMINISTRADOR:
                print(f"Ya existe un admin con el correo {email} (id={existing.id_usuario}). No se hicieron cambios.")
                return 0
            print(f"ERROR: Ya existe un usuario con {email} con rol {existing.rol_usuario.value}. No se convirti? autom?ticamente.")
            return 1

        # evitar choque por documento/telefono seed
        doc = args.documento
        if db.query(Usuario).filter(Usuario.numero_documento == doc).first():
            doc = f"ADM-{int(datetime_now().timestamp())}"  # unlikely fallback

        admin = Usuario(
            tipo_documento=TipoDocumento(settings.INITIAL_ADMIN_TIPO_DOCUMENTO),
            numero_documento=doc,
            nombre=args.nombre,
            apellido=args.apellido,
            fecha_nacimiento=date.fromisoformat(settings.INITIAL_ADMIN_FECHA_NACIMIENTO),
            sexo=Sexo(settings.INITIAL_ADMIN_SEXO),
            telefono=args.telefono,
            email=email,
            password_hash=hash_password(args.password),
            estado_cuenta_interno=EstadoCuentaInterno.DISPONIBLE,
            rol_usuario=RolUsuario.ADMINISTRADOR,
        )
        if hasattr(admin, "verificado"):
            admin.verificado = True
        db.add(admin)
        db.commit()
        db.refresh(admin)
        print(f"Administrador creado correctamente: id={admin.id_usuario} email={admin.email}")
        return 0
    finally:
        db.close()


def datetime_now():
    from datetime import datetime
    return datetime.utcnow()


if __name__ == "__main__":
    raise SystemExit(main())
