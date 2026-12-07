"""Repositorio: acceso a datos de Empresa."""
from sqlalchemy.orm import Session

from app.models.empresa import Empresa
from app.repositories.ubicacion_repository import UbicacionRepository
from app.schemas.empresa import EmpresaCreate


class EmpresaRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, id_empresa: int) -> Empresa | None:
        return self.db.query(Empresa).filter(Empresa.id_empresa == id_empresa).first()

    def get_by_usuario(self, id_usuario: int) -> Empresa | None:
        return self.db.query(Empresa).filter(Empresa.id_usuario == id_usuario).first()

    def list_all(self, skip: int = 0, limit: int = 100) -> list[Empresa]:
        return self.db.query(Empresa).offset(skip).limit(limit).all()

    def create(self, data: EmpresaCreate, id_usuario: int) -> Empresa:
        ubicacion = UbicacionRepository(self.db).create(data.ubicacion)
        empresa = Empresa(
            nombre_empresa=data.nombre_empresa,
            nit_empresa=data.nit_empresa,
            telefono_empresa=data.telefono_empresa,
            email_empresa=data.email_empresa,
            id_ubicacion=ubicacion.id_ubicacion,
            id_usuario=id_usuario,
        )
        self.db.add(empresa)
        self.db.flush()
        return empresa
