"""Repositorio: acceso a datos de HojaVida, ExperienciaLaboral y Estudios."""
from sqlalchemy.orm import Session

from app.models.hoja_vida import HojaVida
from app.models.experiencia_laboral import ExperienciaLaboral
from app.models.estudios import Estudios
from app.repositories.ubicacion_repository import UbicacionRepository
from app.schemas.hoja_vida import HojaVidaCreate, ExperienciaLaboralCreate, EstudiosCreate


class HojaVidaRepository:
    def __init__(self, db: Session):
        self.db = db

    def get_by_usuario(self, id_usuario: int) -> HojaVida | None:
        return self.db.query(HojaVida).filter(HojaVida.id_usuario == id_usuario).first()

    def create(self, data: HojaVidaCreate, id_usuario: int) -> HojaVida:
        hoja_vida = HojaVida(url_foto_perfil=data.url_foto_perfil, id_usuario=id_usuario)
        self.db.add(hoja_vida)
        # flush (no commit): igual que en empresa_repository, AuthService.register
        # hace el commit final para que todo el registro sea atomico.
        self.db.flush()
        return hoja_vida

    def add_experiencia(self, data: ExperienciaLaboralCreate, id_hoja_vida: int) -> ExperienciaLaboral:
        ubicacion = UbicacionRepository(self.db).create(data.ubicacion)
        experiencia = ExperienciaLaboral(
            nombre_empresa=data.nombre_empresa,
            cargo=data.cargo,
            numero_contacto=data.numero_contacto,
            email_contacto=data.email_contacto,
            fecha_inicio_ex=data.fecha_inicio_ex,
            fecha_fin_ex=data.fecha_fin_ex,
            url_certificado=data.url_certificado,
            id_ubicacion=ubicacion.id_ubicacion,
            id_hoja_vida=id_hoja_vida,
        )
        self.db.add(experiencia)
        self.db.commit()
        self.db.refresh(experiencia)
        return experiencia

    def add_estudio(self, data: EstudiosCreate, id_hoja_vida: int) -> Estudios:
        ubicacion = UbicacionRepository(self.db).create(data.ubicacion)
        estudio = Estudios(
            nombre_estudio=data.nombre_estudio,
            tipo_estudio=data.tipo_estudio,
            nombre_institucion=data.nombre_institucion,
            fecha_inicio_e=data.fecha_inicio_e,
            fecha_fin_e=data.fecha_fin_e,
            url_certificado=data.url_certificado,
            id_ubicacion=ubicacion.id_ubicacion,
            id_hoja_vida=id_hoja_vida,
        )
        self.db.add(estudio)
        self.db.commit()
        self.db.refresh(estudio)
        return estudio

    def list_experiencias(self, id_hoja_vida: int) -> list[ExperienciaLaboral]:
        return self.db.query(ExperienciaLaboral).filter(ExperienciaLaboral.id_hoja_vida == id_hoja_vida).all()

    def list_estudios(self, id_hoja_vida: int) -> list[Estudios]:
        return self.db.query(Estudios).filter(Estudios.id_hoja_vida == id_hoja_vida).all()
