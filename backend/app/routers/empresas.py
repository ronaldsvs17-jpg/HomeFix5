"""Endpoints de Empresa: solo consulta por usuario (se necesita al publicar una oferta)."""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.core.dependencies import get_current_user
from app.schemas.empresa import EmpresaResponse
from app.services.empresa_service import EmpresaService

router = APIRouter(prefix="/empresas", tags=["Empresas"])


@router.get("/usuario/{id_usuario}", response_model=EmpresaResponse)
def get_empresa_por_usuario(
    id_usuario: int,
    db: Session = Depends(get_db),
    usuario=Depends(get_current_user),
):
    # Cada usuario solo consulta su propia empresa.
    if usuario.id_usuario != id_usuario:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Solo puedes consultar tu propia empresa",
        )
    return EmpresaService(db).get_by_usuario(id_usuario)
