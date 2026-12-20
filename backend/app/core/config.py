"""
Configuracion central de la aplicacion. Lee las variables de entorno
desde backend/.env (misma convencion que ya traia el proyecto).
"""
from pathlib import Path
from typing import List, Optional
import json

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[2]


class Settings(BaseSettings):
    DATABASE_URL: str

    JWT_SECRET_KEY: str
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30

    BACKEND_CORS_ORIGINS: str = '["http://localhost:5173"]'

    # ── Correo ────────────────────────────────────────────────────────────
    # Proveedor: "auto" | "sendgrid" | "resend" | "smtp" | "none".
    # En Railway (planes Free/Hobby) el SMTP saliente está bloqueado, así que
    # "auto" prioriza las APIs HTTPS de SendGrid/Resend y deja SMTP como
    # último recurso para desarrollo local o plan Pro.
    EMAIL_PROVIDER: str = "auto"
    SENDGRID_API_KEY: Optional[str] = None
    RESEND_API_KEY: Optional[str] = None
    EMAIL_FROM: Optional[str] = None
    EMAIL_FROM_NAME: str = "HomeFix"
    EMAIL_REPLY_TO: Optional[str] = None

    # SMTP (solo desarrollo local o Railway Pro).
    SMTP_HOST: Optional[str] = None
    SMTP_PORT: int = 587
    SMTP_USER: Optional[str] = None
    SMTP_PASSWORD: Optional[str] = None
    SMTP_USE_SSL: bool = False  # True para puerto 465 (SSL directo)

    FRONTEND_URL: str = "http://localhost:5173"

    # ── Código de verificación ────────────────────────────────────────────
    # Minutos de validez del código de 6 dígitos.
    VERIFICATION_TOKEN_EXPIRE_MINUTES: int = 15
    # Intentos permitidos por código antes de invalidarlo.
    VERIFICATION_CODE_MAX_ATTEMPTS: int = 5
    # Segundos mínimos entre envíos para el mismo correo.
    VERIFICATION_RESEND_COOLDOWN_SECONDS: int = 60

    # Crea las tablas que falten al arrancar (útil en Railway con una base
    # de datos nueva). No modifica tablas existentes.
    AUTO_CREATE_TABLES: bool = True

    # -- Admin / seguridad --
    ADMIN_LOGIN_MAX_ATTEMPTS: int = 5
    ADMIN_LOGIN_WINDOW_MINUTES: int = 15
    ADMIN_LOGIN_BLOCK_MINUTES: int = 15
    # Bootstrap del primer admin (solo script, no hardcodeado)
    INITIAL_ADMIN_EMAIL: str | None = None
    INITIAL_ADMIN_PASSWORD: str | None = None
    INITIAL_ADMIN_NOMBRE: str = "Admin"
    INITIAL_ADMIN_APELLIDO: str = "HomeFix"
    INITIAL_ADMIN_TIPO_DOCUMENTO: str = "CC"
    INITIAL_ADMIN_NUMERO_DOCUMENTO: str = "0000000000"
    INITIAL_ADMIN_TELEFONO: str = "0000000000"
    INITIAL_ADMIN_FECHA_NACIMIENTO: str = "1990-01-01"
    INITIAL_ADMIN_SEXO: str = "OTRO"

    model_config = SettingsConfigDict(
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    def model_post_init(self, __context) -> None:
        # Render y otros proveedores entregan postgres://; SQLAlchemy+psycopg
        # necesita postgresql+psycopg://
        url = self.DATABASE_URL
        if url.startswith("postgres://"):
            object.__setattr__(self, "DATABASE_URL", url.replace("postgres://", "postgresql+psycopg://", 1))
        elif url.startswith("postgresql://") and "+psycopg" not in url:
            object.__setattr__(self, "DATABASE_URL", url.replace("postgresql://", "postgresql+psycopg://", 1))

    @property
    def cors_origins_list(self) -> List[str]:
        raw = (self.BACKEND_CORS_ORIGINS or "").strip()
        if not raw:
            return []
        try:
            value = json.loads(raw)
            if isinstance(value, list):
                return [str(item).strip() for item in value if str(item).strip()]
            return [str(value).strip()]
        except json.JSONDecodeError:
            # También acepta una lista separada por comas, con o sin los
            # corchetes externos (p. ej. "[a, b]" o "a, b").
            if raw.startswith("[") and raw.endswith("]"):
                raw = raw[1:-1]
            return [item.strip().strip('"').strip("'") for item in raw.split(",") if item.strip()]

    @property
    def email_provider(self) -> str:
        """Proveedor efectivo de correo, resuelto a partir de las variables."""
        requested = (self.EMAIL_PROVIDER or "auto").strip().lower()
        if requested in {"sendgrid", "resend", "smtp", "none"}:
            return requested

        if self.SENDGRID_API_KEY:
            return "sendgrid"
        if self.RESEND_API_KEY:
            return "resend"
        # Compatibilidad: quien ya tenía SMTP de SendGrid configurado puede
        # reutilizar esa misma API Key (empieza por "SG.") por HTTPS.
        if (
            self.SMTP_HOST == "smtp.sendgrid.net"
            and (self.SMTP_PASSWORD or "").startswith("SG.")
        ):
            return "sendgrid"
        if self.SMTP_HOST and self.SMTP_USER and self.SMTP_PASSWORD:
            return "smtp"
        return "none"

    @property
    def email_configured(self) -> bool:
        provider = self.email_provider
        if provider == "none" or not self.EMAIL_FROM:
            return False
        if provider == "sendgrid":
            return bool(self.SENDGRID_API_KEY or self.SMTP_PASSWORD)
        if provider == "resend":
            return bool(self.RESEND_API_KEY)
        return bool(self.SMTP_HOST and self.SMTP_USER and self.SMTP_PASSWORD)

    @property
    def smtp_configured(self) -> bool:
        """Alias de compatibilidad con código antiguo."""
        return self.email_configured


settings = Settings()
