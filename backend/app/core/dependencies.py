"""Dependencias reutilizables de FastAPI: usuario autenticado actual."""
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.core.security import decode_access_token
from app.repositories.usuario_repository import UsuarioRepository
from app.models.usuario import Usuario, EstadoCuentaInterno

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> Usuario:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="No se pudo validar las credenciales",
        headers={"WWW-Authenticate": "Bearer"},
    )
    payload = decode_access_token(token)
    if payload is None or "sub" not in payload:
        raise credentials_exception

    usuario = UsuarioRepository(db).get_by_email(payload["sub"])
    if usuario is None:
        raise credentials_exception
    if usuario.estado_cuenta_interno == EstadoCuentaInterno.DESACTIVADO:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="La cuenta está desactivada",
        )
    return usuario
