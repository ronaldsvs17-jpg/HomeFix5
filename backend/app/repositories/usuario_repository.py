"""Repositorio: acceso a datos de Usuario."""
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.models.usuario import Usuario
from app.schemas.usuario import UsuarioCreate, UsuarioUpdate
from app.core.security import hash_password


class UsuarioRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_id(self, id_usuario: int) -> Usuario | None:
        return self.db.query(Usuario).filter(Usuario.id_usuario == id_usuario).first()

    def get_by_email(self, email: str) -> Usuario | None:
        email_norm = str(email).strip().lower()
        return self.db.query(Usuario).filter(func.lower(Usuario.email) == email_norm).first()

    def get_by_documento(self, numero_documento: str) -> Usuario | None:
        return self.db.query(Usuario).filter(Usuario.numero_documento == numero_documento).first()

    def list_all(self, skip: int = 0, limit: int = 100, rol=None) -> list[Usuario]:
        query = self.db.query(Usuario)
        if rol is not None:
            query = query.filter(Usuario.rol_usuario == rol)
        return query.offset(skip).limit(limit).all()

    def create(self, data: UsuarioCreate, password_hash: str | None = None) -> Usuario:
        # Nota de diseño: la tabla "usuario" de baseDB.sql no tiene columna
        # de ubicacion propia (solo empresa/experiencia_laboral/estudios la
        # tienen). Por eso la ubicacion enviada en el registro se usa en
        # AuthService para crear la empresa (rol CONTRATISTA) y no se
        # persiste aqui. Ver README del backend para mas detalle.
        usuario = Usuario(
            tipo_documento=data.tipo_documento,
            numero_documento=data.numero_documento,
            nombre=data.nombre,
            apellido=data.apellido,
            fecha_nacimiento=data.fecha_nacimiento,
            sexo=data.sexo,
            telefono=data.telefono,
            email=str(data.email).strip().lower(),
            password_hash=password_hash or hash_password(data.password),
            rol_usuario=data.rol_usuario,
        )
        self.db.add(usuario)
        # flush (no commit): AuthService.register hace el commit final una
        # vez que usuario + empresa/hoja_vida quedaron creados con exito,
        # para que un fallo posterior revierta tambien este usuario.
        self.db.flush()
        return usuario

    def update(self, usuario: Usuario, data: UsuarioUpdate) -> Usuario:
        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(usuario, field, value)
        self.db.commit()
        self.db.refresh(usuario)
        return usuario

    def update_password(self, usuario: Usuario, new_password: str) -> Usuario:
        usuario.password_hash = hash_password(new_password)
        self.db.commit()
        self.db.refresh(usuario)
        return usuario
