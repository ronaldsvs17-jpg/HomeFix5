"""Endpoints de autenticacion: registro con verificacion por correo, login y usuario actual."""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.schemas.usuario import UsuarioCreate, UsuarioResponse
from app.schemas.auth import (
    LoginRequest,
    TokenResponse,
    RequestVerificationResponse,
    VerifyAndRegisterRequest,
    VerifyAndRegisterResponse,
    ResendVerificationRequest,
)
from app.services.auth_service import AuthService
from app.core.dependencies import get_current_user

router = APIRouter(prefix="/auth", tags=["Autenticacion"])


@router.post(
    "/request-verification",
    response_model=RequestVerificationResponse,
    summary="Solicita un código de seguridad de 6 dígitos por correo",
)
def request_verification(data: UsuarioCreate, db: Session = Depends(get_db)):
    return AuthService(db).request_verification(data)


@router.post(
    "/verify-and-register",
    response_model=VerifyAndRegisterResponse,
    summary="Valida el código del correo y crea la cuenta",
)
def verify_and_register(data: VerifyAndRegisterRequest, db: Session = Depends(get_db)):
    return AuthService(db).verify_and_register(data)


@router.post(
    "/resend-verification",
    response_model=RequestVerificationResponse,
    summary="Reenvía un código de seguridad a un correo pendiente",
)
def resend_verification(data: ResendVerificationRequest, db: Session = Depends(get_db)):
    return AuthService(db).resend_verification(str(data.email))


@router.post("/login", response_model=TokenResponse)
def login(data: LoginRequest, db: Session = Depends(get_db)):
    return AuthService(db).login(data)


@router.get("/me", response_model=UsuarioResponse)
def me(usuario=Depends(get_current_user)):
    return usuario

