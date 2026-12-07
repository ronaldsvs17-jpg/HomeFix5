"""Repositorio: acceso a datos de Ubicacion."""
from sqlalchemy.orm import Session

from app.models.ubicacion import Ubicacion
from app.schemas.usuario import UbicacionCreate


class UbicacionRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, data: UbicacionCreate) -> Ubicacion:
        ubicacion = Ubicacion(**data.model_dump())
        self.db.add(ubicacion)
        self.db.flush()
        return ubicacion

    def get_by_id(self, id_ubicacion: int) -> Ubicacion | None:
        return self.db.query(Ubicacion).filter(Ubicacion.id_ubicacion == id_ubicacion).first()
