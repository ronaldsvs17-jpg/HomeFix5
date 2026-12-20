"""Modelo ORM: usuario (tabla ya existente en baseDB.sql)."""
import enum

from sqlalchemy import Column, BigInteger, String, Date, DateTime, Boolean, Enum as SqlEnum, text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.connection import Base


class TipoDocumento(str, enum.Enum):
    CC = "CC"
    CE = "CE"
    PPT = "PPT"
    PEP = "PEP"
    PASAPORTE = "PASAPORTE"


class Sexo(str, enum.Enum):
    MASCULINO = "MASCULINO"
    FEMENINO = "FEMENINO"
    OTRO = "OTRO"


class RolUsuario(str, enum.Enum):
    EMPLEADO = "EMPLEADO"
    CONTRATISTA = "CONTRATISTA"
    ADMINISTRADOR = "ADMINISTRADOR"


class EstadoCuentaInterno(str, enum.Enum):
    OCUPADO = "OCUPADO"
    DISPONIBLE = "DISPONIBLE"
    DESACTIVADO = "DESACTIVADO"


class Usuario(Base):
    __tablename__ = "usuario"

    id_usuario = Column(BigInteger, primary_key=True)
    tipo_documento = Column(SqlEnum(TipoDocumento, name="tipo_documento_enum", values_callable=lambda enum_cls: [e.value for e in enum_cls]), nullable=False)
    numero_documento = Column(String(25), unique=True, nullable=False)
    nombre = Column(String(100), nullable=False)
    apellido = Column(String(100), nullable=False)
    fecha_nacimiento = Column(Date, nullable=False)
    sexo = Column(SqlEnum(Sexo, name="sexo_enum", values_callable=lambda enum_cls: [e.value for e in enum_cls]), nullable=False)
    telefono = Column(String(20), unique=True, nullable=False)
    email = Column(String(150), unique=True, nullable=False)
    # La columna en la base de datos se llama "contrasena_hash" (sin enye,
    # a proposito: un nombre de columna con tilde/enye puede corromperse al
    # cargar el .sql desde una terminal de Windows con otra codificacion).
    password_hash = Column("contrasena_hash", String(255), nullable=False)
    estado_cuenta_interno = Column(
        SqlEnum(EstadoCuentaInterno, name="estado_cuenta_interno_enum", values_callable=lambda enum_cls: [e.value for e in enum_cls]),
        nullable=False,
        default=EstadoCuentaInterno.DISPONIBLE,
    )
    rol_usuario = Column(SqlEnum(RolUsuario, name="rol_usuario_enum", values_callable=lambda enum_cls: [e.value for e in enum_cls]), nullable=False)
    fecha_creacion = Column(DateTime(timezone=True), server_default=func.now())
    fecha_actualizacion = Column(DateTime(timezone=True), server_default=func.now())
    verificado = Column(Boolean, nullable=False, default=False, server_default=text("false"))

    certificados = relationship("Certificado", back_populates="usuario", cascade="all, delete-orphan")
    empresas = relationship("Empresa", back_populates="usuario", cascade="all, delete-orphan")
    hoja_vida = relationship("HojaVida", back_populates="usuario", uselist=False, cascade="all, delete-orphan")
    turnos_publicados = relationship("PostulacionTurno", back_populates="usuario", cascade="all, delete-orphan")
    postulaciones = relationship("Postulados", back_populates="usuario", cascade="all, delete-orphan")
