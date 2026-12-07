export type Role = "trabajador" | "empleador";

export interface User {
  id: string;
  nombre: string;
  apellido: string;
  tipoDocumento: string;
  documento: string;
  fechaNacimiento: string;
  sexo: string;
  telefono: string;
  correo: string;
  ciudad: string;
  localidad?: string;
  barrio: string;
  direccion: string;
  rol: Role;
  // Campos opcionales que pueden completarse posteriormente desde el perfil.
  especialidad?: string;
  experiencia?: number;
  servicio?: string;
  descripcion?: string;
  skills?: string[];
  hojaVida?: string;
  estudios?: string;
  empresa?: {
    nombre: string;
    nit: string;
    telefono: string;
    correo: string;
    descripcion: string;
    sector: string;
  };
  password: string;
}
