"""
Servicio de logica de negocio para ofertas (PostulacionTurno) y postulaciones
(Postulados): publicar, listar, postularse y gestionar el estado de
contratación de cada postulante.
"""
from sqlalchemy.orm import Session
from fastapi import HTTPException, status

from app.repositories.postulacion_repository import PostulacionRepository
from app.repositories.empresa_repository import EmpresaRepository
from app.models.postulacion_turno import EstadoPostulacion
from app.models.contratacion import EstadoContratacion
from app.models.calificacion import NumeroEstrella
from app.schemas.postulacion_turno import PostulacionTurnoCreate

# Estados en los que el turno se considera "confirmado" para el trabajador.
ESTADOS_CONFIRMADOS = {
    EstadoContratacion.EN_PROCESO,
    EstadoContratacion.CONTRATADO,
    EstadoContratacion.FINALIZADO,
}


class PostulacionService:
    def __init__(self, db: Session):
        self.db = db
        self.repo = PostulacionRepository(db)

    def get_turno(self, id_postulacion_turno: int):
        turno = self.repo.get_turno_by_id(id_postulacion_turno)
        if not turno:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Turno no encontrado")
        return turno

    def list_turnos(self, skip: int = 0, limit: int = 100):
        return self.repo.list_turnos(skip, limit)

    def create_turno(self, data: PostulacionTurnoCreate, id_usuario: int):
        # La empresa debe pertenecer al contratista autenticado: no se confía
        # en el id_empresa que llega del cliente.
        empresa = EmpresaRepository(self.db).get_by_id(data.id_empresa)
        if not empresa or empresa.id_usuario != id_usuario:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="La empresa indicada no pertenece a tu cuenta",
            )
        return self.repo.create_turno(data, id_usuario)

    def postularse(self, id_postulacion_turno: int, id_usuario: int):
        turno = self.get_turno(id_postulacion_turno)
        if turno.estado_postulacion != EstadoPostulacion.PENDIENTE:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Esta oferta ya no esta disponible")

        from datetime import date

        if turno.fecha_cierre_postulacion and turno.fecha_cierre_postulacion < date.today():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="El plazo de postulación de esta oferta ya cerró",
            )
        if self.repo.get_postulado(id_postulacion_turno, id_usuario):
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Ya postulaste a esta oferta")
        return self.repo.create_postulado(id_postulacion_turno, id_usuario)

    def list_postulados_por_usuario(self, id_usuario: int):
        return self.repo.list_postulados_por_usuario(id_usuario)

    def list_postulaciones_recibidas_por_empleador(self, id_usuario: int):
        return self.repo.list_postulaciones_recibidas_por_empleador(id_usuario)

    # ------------------------------------------------------------------
    # Gestión del estado (empleador)
    # ------------------------------------------------------------------
    def _postulado_del_empleador(self, id_postulado: int, id_usuario: int):
        postulado = self.repo.get_postulado_by_id(id_postulado)
        if not postulado:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Postulación no encontrada",
            )
        turno = postulado.turno
        if not turno or turno.id_usuario != id_usuario:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="No puedes gestionar postulaciones de ofertas de otra empresa",
            )
        return postulado

    def actualizar_estado_postulado(
        self, id_postulado: int, estado: EstadoContratacion, id_usuario: int
    ):
        postulado = self._postulado_del_empleador(id_postulado, id_usuario)

        if not isinstance(estado, EstadoContratacion):
            try:
                estado = EstadoContratacion(str(estado))
            except ValueError as exc:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Estado de contratación no válido",
                ) from exc

        contratacion = self.repo.upsert_contratacion(id_postulado, estado)

        # Mantener sincronizado el campo legado para las vistas que aún lo usan.
        if estado == EstadoContratacion.CANCELADO:
            postulado.estado_postulacion = EstadoPostulacion.RECHAZADA
        elif estado in ESTADOS_CONFIRMADOS:
            postulado.estado_postulacion = EstadoPostulacion.ACEPTADA
        else:
            postulado.estado_postulacion = EstadoPostulacion.PENDIENTE
        self.db.commit()
        self.db.refresh(postulado)

        return {
            "ok": True,
            "id_postulado": postulado.id_postulado,
            "estado_postulacion": postulado.estado_postulacion,
            "estado_contratacion": contratacion.estado_contratacion,
        }

    def crear_calificacion(
        self,
        id_postulado: int,
        numero_estrella: int,
        comentario: str | None,
        id_usuario: int,
    ):
        self._postulado_del_empleador(id_postulado, id_usuario)

        if not 1 <= numero_estrella <= 5:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="La calificación debe estar entre 1 y 5 estrellas",
            )

        contratacion = self.repo.get_contratacion(id_postulado)
        if not contratacion:
            # Permite calificar aunque todavía no se haya fijado un estado.
            contratacion = self.repo.upsert_contratacion(
                id_postulado, EstadoContratacion.PENDIENTE
            )

        calificacion = self.repo.create_calificacion(
            contratacion.id_contratacion,
            NumeroEstrella(str(numero_estrella)),
            (comentario or "").strip() or None,
        )
        return {
            "id_calificacion": calificacion.id_calificacion,
            "numero_estrella": int(calificacion.numero_estrella.value),
            "comentario": calificacion.comentario,
            "fecha_creacion": calificacion.fecha_creacion,
        }
