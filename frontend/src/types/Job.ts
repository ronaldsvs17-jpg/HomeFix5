export type JobStatus = "publicada" | "cerrada" | "asignada" | "finalizada";

export interface JobPosting {
  id: string;
  estadoTurno: JobStatus;
  fechaPostulacion: string;
  fechaCierre: string;
  fechaTurno: string;
  horaInicio: string;
  horaFin: string;
  tipoLabor: string;
  especificacionLabor: string;
  valorServicioHora: number;
  idUsuario: string;
  idEmpresa: string;
  fechaCreacion: string;
  fechaActualizacion: string;
}
