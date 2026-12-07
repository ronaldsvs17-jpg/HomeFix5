/**
 * Traduce entre las formas del frontend (types/User.ts, types/Job.ts) y los
 * esquemas reales del backend (baseDB.sql). El backend NO se modifica, asi
 * que todas las diferencias de nombres, mayusculas/acentos y roles se
 * resuelven aqui.
 *
 * Decisiones de diseño confirmadas con el usuario:
 * 1) La tabla "usuario" no tiene columna de ubicacion propia. La ubicacion
 *    capturada en el registro se usa para crear la Empresa cuando el rol es
 *    CONTRATISTA; para EMPLEADO no se persiste en el backend.
 * 2) Mapeo de roles: EMPLEADO (backend) = "trabajador" (frontend),
 *    CONTRATISTA (backend) = "empleador" (frontend).
 * 3) Campos libres de perfil sin columna en el backend (descripcion,
 *    especialidad, experiencia, servicio, skills, hojaVida y estudios como
 *    texto libre, y los datos de empresa que el backend no modela como
 *    descripcion/sector) se guardan solo en una cache local del navegador
 *    (ver services/profileExtras.ts) y nunca se envian al backend.
 */
import type { Role, User } from "../types/User";

export const ROLE_FRONT_TO_BACK: Record<Role, "EMPLEADO" | "CONTRATISTA"> = {
  trabajador: "EMPLEADO",
  empleador: "CONTRATISTA",
};

export const ROLE_BACK_TO_FRONT: Record<string, Role> = {
  EMPLEADO: "trabajador",
  CONTRATISTA: "empleador",
  // Un ADMINISTRADOR no tiene panel propio en este frontend; se trata como
  // "empleador" para no romper el layout si llegara a iniciar sesion.
  ADMINISTRADOR: "empleador",
};

const SEXO_FRONT_TO_BACK: Record<string, string> = {
  Masculino: "MASCULINO",
  Femenino: "FEMENINO",
  Otro: "OTRO",
};

const SEXO_BACK_TO_FRONT: Record<string, string> = {
  MASCULINO: "Masculino",
  FEMENINO: "Femenino",
  OTRO: "Otro",
};

const TIPO_DOC_FRONT_TO_BACK: Record<string, string> = {
  CC: "CC",
  CE: "CE",
  Pasaporte: "PASAPORTE",
  PEP: "PEP",
  PPT: "PPT",
};

const TIPO_DOC_BACK_TO_FRONT: Record<string, string> = {
  CC: "CC",
  CE: "CE",
  PASAPORTE: "Pasaporte",
  PEP: "PEP",
  PPT: "PPT",
};

/** Quita tildes/diacriticos para comparar "Chía" con "Chia", etc. */
function stripAccents(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase();
}

const CIUDAD_ENUM_VALUES = [
  "Bogotá", "Soacha", "Chia", "Cota", "Funza", "Mosquera", "Madrid",
  "La Calera", "Sibate", "Cajica", "Tenjo", "Tabio", "Zipaquira", "Sopo",
  "Gachancipa", "Facatativa", "Tocancipa",
];

const LOCALIDAD_ENUM_VALUES = [
  "Usaquen", "Chapinero", "Santa Fe", "San Cristobal", "Usme", "Tunjuelito",
  "Bosa", "Kennedy", "Fontibon", "Engativa", "Suba", "Barrios Unidos",
  "Teusaquillo", "Los Martires", "Antonio Nariño", "Puente Aranda",
  "La Candelaria", "Rafael Uribe Uribe", "Ciudad Bolivar", "Sumapaz",
];

function matchEnumValue(label: string, enumValues: string[]): string | null {
  const normalized = stripAccents(label);
  return enumValues.find((v) => stripAccents(v) === normalized) ?? null;
}

/** Convierte la ciudad elegida en el formulario al valor del enum del backend. */
export function ciudadToBackend(ciudad: string): string {
  const match = matchEnumValue(ciudad, CIUDAD_ENUM_VALUES);
  if (!match) throw new Error(`Ciudad "${ciudad}" no reconocida por el backend`);
  return match;
}

/** Convierte la localidad elegida en el formulario al valor del enum del backend. */
export function localidadToBackend(localidad: string): string {
  const match = matchEnumValue(localidad, LOCALIDAD_ENUM_VALUES);
  if (!match) throw new Error(`Localidad "${localidad}" no reconocida por el backend`);
  return match;
}

export function sexoToBackend(sexo: string): string {
  return SEXO_FRONT_TO_BACK[sexo] ?? sexo.toUpperCase();
}

export function sexoToFront(sexo: string): string {
  return SEXO_BACK_TO_FRONT[sexo] ?? sexo;
}

export function tipoDocumentoToBackend(tipo: string): string {
  return TIPO_DOC_FRONT_TO_BACK[tipo] ?? tipo;
}

export function tipoDocumentoToFront(tipo: string): string {
  return TIPO_DOC_BACK_TO_FRONT[tipo] ?? tipo;
}

/** Forma que espera el backend para iniciar el registro (código por correo). */
export interface UsuarioCreatePayload {
  tipo_documento: string;
  numero_documento: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string;
  sexo: string;
  telefono: string;
  email: string;
  password: string;
  rol_usuario: string;
  ubicacion: {
    numero_direccion: string;
    ciudad_lista: string;
    localidad_lista: string;
    barrio: string;
  };
}

/**
 * Construye el payload de registro para el backend a partir de los datos
 * del formulario del frontend (Omit<User, "id">).
 *
 * localidad/ciudad_lista para Bogota se toman del formulario; para otras
 * ciudades, la localidad no aplica en la UI, asi que se usa una localidad
 * fija ("Usaquen") solo para satisfacer el NOT NULL del backend en el caso
 * CONTRATISTA (unica situacion en la que la ubicacion se persiste).
 */
export function toUsuarioCreatePayload(data: Omit<User, "id">): UsuarioCreatePayload {
  const ciudadBack = ciudadToBackend(data.ciudad);
  const localidadBack = data.localidad
    ? localidadToBackend(data.localidad)
    : "Usaquen";

  return {
    tipo_documento: tipoDocumentoToBackend(data.tipoDocumento),
    numero_documento: data.documento,
    nombre: data.nombre,
    apellido: data.apellido,
    fecha_nacimiento: data.fechaNacimiento,
    sexo: sexoToBackend(data.sexo),
    telefono: data.telefono,
    email: data.correo,
    password: data.password,
    rol_usuario: ROLE_FRONT_TO_BACK[data.rol],
    ubicacion: {
      numero_direccion: data.direccion,
      ciudad_lista: ciudadBack,
      localidad_lista: localidadBack,
      barrio: data.barrio,
    },
  };
}

/** Forma que devuelve el backend en UsuarioResponse. */
export interface UsuarioResponsePayload {
  id_usuario: number;
  tipo_documento: string;
  numero_documento: string;
  nombre: string;
  apellido: string;
  fecha_nacimiento: string;
  sexo: string;
  telefono: string;
  email: string;
  estado_cuenta_interno: string;
  rol_usuario: string;
  fecha_creacion: string;
}

/**
 * Combina lo que el backend realmente sabe del usuario (autoritativo) con
 * los campos "extra" que solo existen en la cache local del navegador
 * (ver profileExtras.ts) porque el backend no tiene donde guardarlos.
 */
export function userFromBackend(
  backendUser: UsuarioResponsePayload,
  extras: Partial<User> = {}
): User {
  return {
    id: String(backendUser.id_usuario),
    nombre: backendUser.nombre,
    apellido: backendUser.apellido,
    tipoDocumento: tipoDocumentoToFront(backendUser.tipo_documento),
    documento: backendUser.numero_documento,
    fechaNacimiento: backendUser.fecha_nacimiento,
    sexo: sexoToFront(backendUser.sexo),
    telefono: backendUser.telefono,
    correo: backendUser.email,
    rol: ROLE_BACK_TO_FRONT[backendUser.rol_usuario] ?? "trabajador",
    ciudad: "",
    barrio: "",
    direccion: "",
    password: "",
    ...extras,
  };
}
