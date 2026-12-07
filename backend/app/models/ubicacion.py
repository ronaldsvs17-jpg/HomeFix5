"""Modelo ORM: ubicacion."""
import enum

from sqlalchemy import Column, BigInteger, String, DateTime, Enum as SqlEnum
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database.connection import Base


class CiudadLista(str, enum.Enum):
    BOGOTA = "Bogotá"
    SOACHA = "Soacha"
    CHIA = "Chia"
    COTA = "Cota"
    FUNZA = "Funza"
    MOSQUERA = "Mosquera"
    MADRID = "Madrid"
    LA_CALERA = "La Calera"
    SIBATE = "Sibate"
    CAJICA = "Cajica"
    TENJO = "Tenjo"
    TABIO = "Tabio"
    ZIPAQUIRA = "Zipaquira"
    SOPO = "Sopo"
    GACHANCIPA = "Gachancipa"
    FACATATIVA = "Facatativa"
    TOCANCIPA = "Tocancipa"


class LocalidadLista(str, enum.Enum):
    USAQUEN = "Usaquen"
    CHAPINERO = "Chapinero"
    SANTA_FE = "Santa Fe"
    SAN_CRISTOBAL = "San Cristobal"
    USME = "Usme"
    TUNJUELITO = "Tunjuelito"
    BOSA = "Bosa"
    KENNEDY = "Kennedy"
    FONTIBON = "Fontibon"
    ENGATIVA = "Engativa"
    SUBA = "Suba"
    BARRIOS_UNIDOS = "Barrios Unidos"
    TEUSAQUILLO = "Teusaquillo"
    LOS_MARTIRES = "Los Martires"
    ANTONIO_NARINO = "Antonio Nariño"
    PUENTE_ARANDA = "Puente Aranda"
    LA_CANDELARIA = "La Candelaria"
    RAFAEL_URIBE_URIBE = "Rafael Uribe Uribe"
    CIUDAD_BOLIVAR = "Ciudad Bolivar"
    SUMAPAZ = "Sumapaz"


class Ubicacion(Base):
    __tablename__ = "ubicacion"

    id_ubicacion = Column(BigInteger, primary_key=True)
    numero_direccion = Column(String(255), nullable=False)
    ciudad_lista = Column(SqlEnum(CiudadLista, name="ciudad_lista_enum", values_callable=lambda enum_cls: [e.value for e in enum_cls]), nullable=False)
    localidad_lista = Column(SqlEnum(LocalidadLista, name="localidad_lista_enum", values_callable=lambda enum_cls: [e.value for e in enum_cls]), nullable=False)
    barrio = Column(String(150), nullable=False)
    fecha_creacion = Column(DateTime(timezone=True), server_default=func.now())
    fecha_actualizacion = Column(DateTime(timezone=True), server_default=func.now())

    empresas = relationship("Empresa", back_populates="ubicacion")
    experiencias = relationship("ExperienciaLaboral", back_populates="ubicacion")
    estudios = relationship("Estudios", back_populates="ubicacion")
