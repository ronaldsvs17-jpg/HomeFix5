/**
 * JobsContext (version simplificada).
 *
 * - jobs: todas las ofertas del backend.
 * - appliedJobIds: ofertas a las que el EMPLEADO ya se postulo.
 * - discardedJobIds: ofertas que el EMPLEADO descarto. El backend no tiene
 *   el concepto de "descartar", asi que se guarda en localStorage por usuario.
 */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { JobPosting, JobStatus } from "../types/Job";
import { jobsService, type MiPostulacionPayload, type TurnoPayload } from "../services/jobsService";
import { apiErrorMessage } from "../services/api";
import { useAuth } from "./AuthContext";

type Result = { ok: boolean; message: string };

interface JobsContextType {
  jobs: JobPosting[];
  appliedJobIds: Set<string>;
  discardedJobIds: Set<string>;
  /** Postulaciones del empleado con su estado de contratación (solo trabajador). */
  misPostulaciones: MiPostulacionPayload[];
  loading: boolean;
  createJob: (data: Omit<JobPosting, "id" | "fechaCreacion" | "fechaActualizacion" | "estadoTurno">) => Promise<Result>;
  applyToJob: (jobId: string) => Promise<Result>;
  discardJob: (jobId: string) => void;
  refresh: () => Promise<void>;
}

const JobsContext = createContext<JobsContextType | undefined>(undefined);

const ESTADO_TURNO_TO_STATUS: Record<string, JobStatus> = {
  PENDIENTE: "publicada",
  ACEPTADA: "asignada",
  RECHAZADA: "cerrada",
};

const discardedKey = (userId: string) => `homefix_discarded_jobs_${userId}`;

function loadDiscarded(userId: string): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(discardedKey(userId)) || "[]"));
  } catch {
    return new Set();
  }
}

function mapTurno(t: TurnoPayload): JobPosting {
  return {
    id: String(t.id_postulacion_turno),
    estadoTurno: ESTADO_TURNO_TO_STATUS[t.estado_postulacion] ?? "publicada",
    fechaPostulacion: t.fecha_inicio_postulacion,
    fechaCierre: t.fecha_cierre_postulacion,
    fechaTurno: t.fecha_contratacion,
    horaInicio: t.hora_inicio.slice(0, 5),
    horaFin: t.hora_fin.slice(0, 5),
    tipoLabor: t.tipo_labor,
    especificacionLabor: t.especificacion_labor ?? "",
    valorServicioHora: Number(t.valor_servicio_hora),
    // idEmpresa guarda el id_usuario del empleador para poder comparar con user.id.
    idUsuario: String(t.id_usuario),
    idEmpresa: String(t.id_usuario),
    fechaCreacion: t.fecha_creacion,
    fechaActualizacion: t.fecha_actualizacion,
  };
}

export function JobsProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [jobs, setJobs] = useState<JobPosting[]>([]);
  const [appliedJobIds, setAppliedJobIds] = useState<Set<string>>(new Set());
  const [discardedJobIds, setDiscardedJobIds] = useState<Set<string>>(new Set());
  const [misPostulaciones, setMisPostulaciones] = useState<MiPostulacionPayload[]>([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) {
      setJobs([]);
      setAppliedJobIds(new Set());
      setDiscardedJobIds(new Set());
      setMisPostulaciones([]);
      return;
    }
    setLoading(true);
    try {
      const turnos = await jobsService.listTurnos();
      setJobs(turnos.map(mapTurno));

      if (user.rol === "trabajador") {
        const mias = await jobsService.listMisPostulaciones().catch(() => []);
        setMisPostulaciones(mias);
        setAppliedJobIds(new Set(mias.map((p) => String(p.id_postulacion_turno))));
        setDiscardedJobIds(loadDiscarded(user.id));
      } else {
        setMisPostulaciones([]);
      }
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, [user?.id, user?.rol]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const createJob: JobsContextType["createJob"] = async (data) => {
    try {
      const empresa = await jobsService.getEmpresaDeUsuario(data.idEmpresa);
      await jobsService.createTurno({
        fecha_inicio_postulacion: data.fechaPostulacion,
        fecha_cierre_postulacion: data.fechaCierre,
        fecha_contratacion: data.fechaTurno,
        hora_inicio: data.horaInicio,
        hora_fin: data.horaFin,
        tipo_labor: data.tipoLabor,
        especificacion_labor: data.especificacionLabor,
        valor_servicio_hora: data.valorServicioHora,
        id_empresa: empresa.id_empresa,
      });
      await refresh();
      return { ok: true, message: "La oferta fue publicada correctamente." };
    } catch (error) {
      return { ok: false, message: apiErrorMessage(error, "No se pudo publicar la oferta.") };
    }
  };

  const applyToJob: JobsContextType["applyToJob"] = async (jobId) => {
    try {
      await jobsService.postularse(Number(jobId));
      await refresh();
      return { ok: true, message: "Postulación enviada correctamente." };
    } catch (error) {
      return { ok: false, message: apiErrorMessage(error, "No se pudo enviar la postulación.") };
    }
  };

  const discardJob = (jobId: string) => {
    if (!user) return;
    const next = new Set(discardedJobIds).add(jobId);
    setDiscardedJobIds(next);
    localStorage.setItem(discardedKey(user.id), JSON.stringify([...next]));
  };

  return (
    <JobsContext.Provider value={{ jobs, appliedJobIds, discardedJobIds, misPostulaciones, loading, createJob, applyToJob, discardJob, refresh }}>
      {children}
    </JobsContext.Provider>
  );
}

export const useJobs = () => {
  const ctx = useContext(JobsContext);
  if (!ctx) throw new Error("useJobs debe usarse dentro de JobsProvider");
  return ctx;
};
