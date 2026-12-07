import type { JobPosting, JobStatus } from "../types/Job";

/** Formato de moneda colombiana: $25.000 */
export const money = (n: number) =>
  new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(n);

/** Fecha de hoy en hora local (YYYY-MM-DD). */
export const todayStr = () => {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

const parseDate = (s: string) => new Date(`${s}T12:00:00`);

/** "mié, 5 nov" */
export const formatShort = (s: string) =>
  parseDate(s).toLocaleDateString("es-CO", { weekday: "short", day: "numeric", month: "short" }).replace(".", "");

/** "5 de noviembre de 2026" */
export const formatLong = (s: string) =>
  parseDate(s).toLocaleDateString("es-CO", { day: "numeric", month: "long", year: "numeric" });

/** Días que faltan desde hoy hasta la fecha dada (negativo si ya pasó). */
export const daysUntil = (s: string) =>
  Math.round((parseDate(s).getTime() - parseDate(todayStr()).getTime()) / 86_400_000);

const toMinutes = (v: string) => {
  const [h, m] = v.split(":").map(Number);
  return h * 60 + m;
};

/** Horas entre dos horas "HH:MM". */
export const hoursBetween = (start: string, end: string) => (toMinutes(end) - toMinutes(start)) / 60;

export const formatHours = (h: number) =>
  Number.isInteger(h) ? `${h} h` : `${h.toFixed(1).replace(".", ",")} h`;

export type BadgeTone = "ok" | "urgent" | "soon" | "muted" | "info";

/** Texto y tono para mostrar cuándo cierra una oferta. */
export function closingInfo(fechaCierre: string): { text: string; tone: BadgeTone } {
  const d = daysUntil(fechaCierre);
  if (d < 0) return { text: "Cerrada", tone: "muted" };
  if (d === 0) return { text: "Cierra hoy", tone: "urgent" };
  if (d === 1) return { text: "Cierra mañana", tone: "urgent" };
  if (d <= 3) return { text: `Cierra en ${d} días`, tone: "soon" };
  return { text: `Cierra el ${formatShort(fechaCierre)}`, tone: "ok" };
}

type Tone = "blue" | "amber" | "violet" | "teal" | "rose" | "orange" | "slate";

/** Cada oficio tiene su ícono y color para reconocerlo de un vistazo. */
const LABOR_META: Record<string, { icon: string; tone: Tone }> = {
  "Plomería": { icon: "ti-droplet", tone: "blue" },
  "Electricidad": { icon: "ti-bolt", tone: "amber" },
  "Instalación de cámaras": { icon: "ti-camera", tone: "violet" },
  "Limpieza": { icon: "ti-sparkles", tone: "teal" },
  "Pintura": { icon: "ti-paint", tone: "rose" },
  "Maestro de obra": { icon: "ti-hammer", tone: "orange" },
};

export const laborMeta = (tipo: string) => LABOR_META[tipo] ?? { icon: "ti-tool", tone: "slate" as Tone };

export const STATUS_META: Record<JobStatus, { label: string; tone: BadgeTone }> = {
  publicada: { label: "Abierta", tone: "ok" },
  asignada: { label: "Asignada", tone: "info" },
  cerrada: { label: "Cerrada", tone: "muted" },
  finalizada: { label: "Finalizada", tone: "muted" },
};

/** Una oferta está disponible para el trabajador si está abierta, no venció y no la descartó. */
export const isAvailable = (job: JobPosting, discarded: Set<string>) =>
  job.estadoTurno === "publicada" &&
  (!job.fechaCierre || job.fechaCierre >= todayStr()) &&
  !discarded.has(job.id);

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Estado de contratación de 5 pasos que ve el empleador y el empleado. */
export type ApplicationStatus =
  | "PENDIENTE"
  | "EN_PROCESO"
  | "CONTRATADO"
  | "FINALIZADO"
  | "CANCELADO";

export const APPLICATION_STATUS_ORDER: ApplicationStatus[] = [
  "PENDIENTE",
  "EN_PROCESO",
  "CONTRATADO",
  "FINALIZADO",
  "CANCELADO",
];

export const APPLICATION_STATUS_META: Record<
  ApplicationStatus,
  { label: string; tone: BadgeTone }
> = {
  PENDIENTE: { label: "Pendiente", tone: "soon" },
  EN_PROCESO: { label: "En proceso", tone: "info" },
  CONTRATADO: { label: "Contratado", tone: "ok" },
  FINALIZADO: { label: "Finalizado", tone: "muted" },
  CANCELADO: { label: "Cancelado", tone: "urgent" },
};

/** Normaliza el estado que llega del backend (puede ser null → Pendiente). */
export function applicationStatusMeta(estado?: string | null) {
  const key = (estado || "PENDIENTE").toUpperCase() as ApplicationStatus;
  return APPLICATION_STATUS_META[key] ?? { label: estado || "Pendiente", tone: "muted" as BadgeTone };
}

/** Estados en los que el turno ya está confirmado para el trabajador. */
export function esTurnoConfirmado(estado?: string | null) {
  return estado === "CONTRATADO" || estado === "EN_PROCESO";
}
