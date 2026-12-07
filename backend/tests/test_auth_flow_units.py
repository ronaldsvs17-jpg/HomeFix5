"""Pruebas unitarias del flujo de código de seguridad (sin base de datos)."""
import os

os.environ.setdefault("DATABASE_URL", "postgresql+psycopg://user:pass@localhost:5432/homefix_test")
os.environ.setdefault("JWT_SECRET_KEY", "clave-de-prueba")

import pytest
from pydantic import ValidationError

from app.core.config import Settings
from app.schemas.auth import VerifyAndRegisterRequest
from app.schemas.usuario import UsuarioCreate
from app.services.auth_service import _generate_verification_code
from app.services.email_service import _build_code_message


def _usuario_payload(**overrides):
    payload = {
        "tipo_documento": "CC",
        "numero_documento": "123456789",
        "nombre": "Ana",
        "apellido": "Pérez",
        "fecha_nacimiento": "1990-01-01",
        "sexo": "FEMENINO",
        "telefono": "3001234567",
        "email": "ana@example.com",
        "password": "Clave1!23",
        "rol_usuario": "EMPLEADO",
        "ubicacion": {
            "numero_direccion": "Calle 1 # 2-3",
            "ciudad_lista": "Bogotá",
            "localidad_lista": "Usaquen",
            "barrio": "Centro",
        },
    }
    payload.update(overrides)
    return payload


def test_genera_codigo_de_seis_digitos():
    for _ in range(50):
        code = _generate_verification_code()
        assert len(code) == 6
        assert code.isdigit()


def test_correo_incluye_el_codigo():
    subject, text, html = _build_code_message("123456", "Ana", 15)
    assert "123456" in subject
    assert "123456" in text
    assert "123456" in html
    assert "15 minutos" in text


def test_no_permite_registro_como_administrador():
    with pytest.raises(ValidationError):
        UsuarioCreate.model_validate(_usuario_payload(rol_usuario="ADMINISTRADOR"))


def test_rechaza_contrasena_debil():
    with pytest.raises(ValidationError):
        UsuarioCreate.model_validate(_usuario_payload(password="123456"))


def test_password_placeholder_del_pendiente_es_valida():
    # request_verification guarda este valor junto al hash real.
    data = UsuarioCreate.model_validate(_usuario_payload(password="Aa1!Pending0"))
    assert data.password == "Aa1!Pending0"


def test_payload_pendiente_sobrevive_serializacion_json():
    original = UsuarioCreate.model_validate(_usuario_payload())
    dumped = original.model_dump(mode="json")
    # Lo que guarda request_verification en payload_json.
    dumped["password"] = "Aa1!Pending0"
    dumped["__password_hash"] = "hash-falso"

    # Lo que hace _complete_registration antes de validar.
    dumped.pop("__password_hash")
    restored = UsuarioCreate.model_validate(dumped)

    assert restored.email == original.email
    assert restored.rol_usuario == original.rol_usuario
    assert restored.fecha_nacimiento == original.fecha_nacimiento
    assert restored.ubicacion == original.ubicacion


def test_cors_acepta_json_y_lista_separada_por_comas():
    json_settings = Settings(
        _env_file=None,
        DATABASE_URL="postgresql+psycopg://u:p@localhost:5432/db",
        JWT_SECRET_KEY="test",
        BACKEND_CORS_ORIGINS='["https://a.example","https://b.example"]',
    )
    assert json_settings.cors_origins_list == [
        "https://a.example",
        "https://b.example",
    ]

    csv_settings = Settings(
        _env_file=None,
        DATABASE_URL="postgresql+psycopg://u:p@localhost:5432/db",
        JWT_SECRET_KEY="test",
        BACKEND_CORS_ORIGINS="https://a.example, https://b.example",
    )
    assert csv_settings.cors_origins_list == [
        "https://a.example",
        "https://b.example",
    ]


def test_schema_de_verificacion_exige_seis_digitos():
    ok = VerifyAndRegisterRequest.model_validate(
        {"email": "ana@example.com", "code": "012345"}
    )
    assert ok.code == "012345"

    for invalido in ("12345", "1234567", "abc123"):
        with pytest.raises(ValidationError):
            VerifyAndRegisterRequest.model_validate(
                {"email": "ana@example.com", "code": invalido}
            )


def test_proveedor_de_correo_autodetecta_sendgrid():
    settings = Settings(
        _env_file=None,
        DATABASE_URL="postgresql+psycopg://u:p@localhost:5432/db",
        JWT_SECRET_KEY="test",
        SENDGRID_API_KEY="SG.test",
        EMAIL_FROM="noreply@example.com",
    )
    assert settings.email_provider == "sendgrid"
    assert settings.email_configured is True


def test_sin_credenciales_no_hay_proveedor():
    settings = Settings(
        _env_file=None,
        DATABASE_URL="postgresql+psycopg://u:p@localhost:5432/db",
        JWT_SECRET_KEY="test",
        EMAIL_PROVIDER="auto",
    )
    assert settings.email_provider == "none"
    assert settings.email_configured is False
