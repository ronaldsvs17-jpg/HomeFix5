/**
 * Cache local (por usuario) de los campos de perfil que el backend real
 * (baseDB.sql) no tiene donde guardar: ciudad/localidad/barrio/direccion
 * de un EMPLEADO, y descripcion/especialidad/experiencia/
 * servicio/skills/hojaVida/estudios/datos de empresa que no tienen columna
 * equivalente en las tablas usuario/empresa.
 *
 * Esto es una decision de diseño explicita (ver services/mappers.ts):
 * el usuario del proyecto pidio no modificar el backend, asi que estos
 * campos quedan como una capa cosmetica local en vez de perderse en cada
 * sesion. Los datos realmente importantes (identidad, credenciales, rol,
 * turnos, postulaciones, contrataciones, calificaciones) siempre viven en
 * el backend.
 */
import type { User } from "../types/User";

const PREFIX = "homefix_profile_extra_";

export type ProfileExtras = Partial<
  Pick<
    User,
    | "ciudad"
    | "localidad"
    | "barrio"
    | "direccion"
    | "especialidad"
    | "experiencia"
    | "servicio"
    | "descripcion"
    | "skills"
    | "hojaVida"
    | "estudios"
    | "empresa"
  >
>;

export function loadProfileExtras(idUsuario: string): ProfileExtras {
  try {
    return JSON.parse(localStorage.getItem(PREFIX + idUsuario) || "{}");
  } catch {
    return {};
  }
}

export function saveProfileExtras(idUsuario: string, extras: ProfileExtras): void {
  const current = loadProfileExtras(idUsuario);
  localStorage.setItem(PREFIX + idUsuario, JSON.stringify({ ...current, ...extras }));
}
