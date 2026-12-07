"""Schemas Pydantic para autenticacion."""
from typing import Optional

from pydantic import BaseModel, EmailStr, field_validator

from app.schemas.usuario import UsuarioResponse


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class RequestVerificationResponse(BaseModel):
    ok: bool
    message: str
    expires_in_minutes: Optional[int] = None
    retry_after_seconds: Optional[int] = None


class VerifyAndRegisterRequest(BaseModel):
    """Verificación del registro con código de 6 dígitos."""
    email: EmailStr
    code: str

    @field_validator("code")
    @classmethod
    def codigo_de_seis_digitos(cls, value: str) -> str:
        clean = value.strip()
        if len(clean) != 6 or not clean.isdigit():
            raise ValueError("El código debe tener 6 dígitos")
        return clean


class VerifyAndRegisterResponse(BaseModel):
    ok: bool
    message: str
    access_token: Optional[str] = None
    usuario: Optional[UsuarioResponse] = None


class ResendVerificationRequest(BaseModel):
    email: EmailStr
