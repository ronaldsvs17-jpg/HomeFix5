"""Ofertas de trabajo (turnos) y postulaciones.

- EMPLEADOR (CONTRATISTA): publica ofertas, ve sus postulaciones y gestiona el
  estado de contratación de cada postulante.
- EMPLEADO: ve las ofertas disponibles, se postula y consulta el estado de sus
  postulaciones.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.core.dependencies import get_current_user
from app.models.usuario import RolUsuario
from app.schemas.postulacion_turno import PostulacionTurnoCreate, PostulacionTurnoResponse
from app.schemas.postulados import PostuladosCreate, PostuladosResponse
from app.schemas.postulaciones_recibidas import PostulacionRecibidaResponse
from app.schemas.postulaciones_gestion import (
    CalificacionCreate,
    CalificacionResponse,
    EstadoContratacionUpdate,
    MiPostulacionResponse,
    PostulacionEstadoResponse,
)
from app.services.postulacion_service import PostulacionService

router = APIRouter(prefix="/postulaciones", tags=["Postulaciones"])


def _exigir_rol(usuario, rol: RolUsuario, mensaje: str):
    if usuario.rol_usuario != rol:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=mensaje)


@router.post("/turnos", response_model=PostulacionTurnoResponse, status_code=201)
def create_turno(data: PostulacionTurnoCreate, db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    _exigir_rol(usuario, RolUsuario.CONTRATISTA, "Solo los empleadores pueden publicar ofertas")
    return PostulacionService(db).create_turno(data, usuario.id_usuario)


@router.get("/turnos", response_model=list[PostulacionTurnoResponse])
def list_turnos(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), _usuario=Depends(get_current_user)):
    return PostulacionService(db).list_turnos(skip, limit)


@router.post("/postularse", response_model=PostuladosResponse, status_code=201)
def postularse(data: PostuladosCreate, db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    _exigir_rol(usuario, RolUsuario.EMPLEADO, "Solo los empleados pueden postularse")
    return PostulacionService(db).postularse(data.id_postulacion_turno, usuario.id_usuario)


@router.get("/mis-postulaciones", response_model=list[MiPostulacionResponse])
def mis_postulaciones(db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    _exigir_rol(usuario, RolUsuario.EMPLEADO, "Solo los empleados tienen postulaciones")
    return PostulacionService(db).list_postulados_por_usuario(usuario.id_usuario)


@router.get("/recibidas", response_model=list[PostulacionRecibidaResponse])
def postulaciones_recibidas(db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    _exigir_rol(usuario, RolUsuario.CONTRATISTA, "Solo los empleadores pueden consultar sus postulaciones recibidas")
    return PostulacionService(db).list_postulaciones_recibidas_por_empleador(usuario.id_usuario)


@router.patch("/{id_postulado}/estado", response_model=PostulacionEstadoResponse)
def actualizar_estado_postulado(
    id_postulado: int,
    data: EstadoContratacionUpdate,
    db: Session = Depends(get_db),
    usuario=Depends(get_current_user),
):
    _exigir_rol(usuario, RolUsuario.CONTRATISTA, "Solo los empleadores pueden cambiar el estado")
    return PostulacionService(db).actualizar_estado_postulado(
        id_postulado, data.estado, usuario.id_usuario
    )


@router.post(
    "/{id_postulado}/calificacion",
    response_model=CalificacionResponse,
    status_code=201,
)
def calificar_postulado(
    id_postulado: int,
    data: CalificacionCreate,
    db: Session = Depends(get_db),
    usuario=Depends(get_current_user),
):
    _exigir_rol(usuario, RolUsuario.CONTRATISTA, "Solo los empleadores pueden calificar")
    return PostulacionService(db).crear_calificacion(
        id_postulado, data.numero_estrella, data.comentario, usuario.id_usuario
    )
