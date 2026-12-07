import type { User } from "../types/User";

/** Porcentaje de datos del perfil que ya están completos (0–100). */
export function profileProgress(u: User): number {
  const fields = [
    u.nombre,
    u.apellido,
    u.tipoDocumento,
    u.documento,
    u.fechaNacimiento,
    u.sexo,
    u.telefono,
    u.correo,
    u.ciudad,
    u.barrio,
    u.direccion,
    u.rol === "trabajador" ? u.hojaVida : u.empresa?.nombre,
    u.rol === "trabajador" ? u.estudios : u.empresa?.descripcion,
  ];
  return Math.round((fields.filter(Boolean).length / fields.length) * 100);
}
