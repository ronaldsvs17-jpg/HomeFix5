"""Servicio de logica de negocio para Empresa."""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.repositories.empresa_repository import EmpresaRepository
from app.schemas.empresa import EmpresaCreate


class EmpresaService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = EmpresaRepository(db)

    def get(self, id_empresa: int):
        empresa = self.repo.get_by_id(id_empresa)
        if not empresa:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Empresa no encontrada")
        return empresa

    def get_by_usuario(self, id_usuario: int):
        empresa = self.repo.get_by_usuario(id_usuario)
        if not empresa:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Este usuario no tiene una empresa")
        return empresa

    def list(self, skip: int = 0, limit: int = 100):
        return self.repo.list_all(skip, limit)

    def create(self, data: EmpresaCreate, id_usuario: int):
        if self.repo.get_by_usuario(id_usuario):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="El usuario ya tiene una empresa")
        empresa = self.repo.create(data, id_usuario)
        self.db.commit()
        self.db.refresh(empresa)
        return empresa
