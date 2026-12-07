"""Endpoints de Usuario: solo la edicion del propio perfil."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.core.dependencies import get_current_user
from app.schemas.usuario import UsuarioResponse, UsuarioUpdate
from app.services.usuario_service import UsuarioService

router = APIRouter(prefix="/usuarios", tags=["Usuarios"])


@router.patch("/{id_usuario}", response_model=UsuarioResponse)
def update_usuario(
    id_usuario: int,
    data: UsuarioUpdate,
    db: Session = Depends(get_db),
    usuario=Depends(get_current_user),
):
    # Cada usuario solo puede editar su propio perfil.
    if usuario.id_usuario != id_usuario:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Solo puedes editar tu propio perfil")
    return UsuarioService(db).update(id_usuario, data)
