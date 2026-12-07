"""Servicio de logica de negocio para Usuario."""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.repositories.usuario_repository import UsuarioRepository
from app.schemas.usuario import UsuarioUpdate


class UsuarioService:
    def __init__(self, db: Session):
        self.repo = UsuarioRepository(db)

    def get(self, id_usuario: int):
        usuario = self.repo.get_by_id(id_usuario)
        if not usuario:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuario no encontrado")
        return usuario

    def list(self, skip: int = 0, limit: int = 100, rol=None):
        return self.repo.list_all(skip, limit, rol)

    def update(self, id_usuario: int, data: UsuarioUpdate):
        usuario = self.get(id_usuario)
        return self.repo.update(usuario, data)
