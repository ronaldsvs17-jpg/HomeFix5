import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { JobPosting } from "../types/Job";
import { formatHours, formatShort, hoursBetween, laborMeta, money } from "../utils/jobUi";

/** Tarjeta completa de una oferta. Las acciones cambian según el rol. */
export function JobCard({
  job,
  subtitle,
  badge,
  actions,
}: {
  job: JobPosting;
  subtitle?: string;
  badge?: ReactNode;
  actions?: ReactNode;
}) {
  const meta = laborMeta(job.tipoLabor);
  const hours = hoursBetween(job.horaInicio, job.horaFin);

  return (
    <article className={`job-card tone-${meta.tone}`}>
      <header className="job-header">
        <div className="job-icon"><i className={`ti ${meta.icon}`} /></div>
        <div className="job-meta">
          <h3>{job.tipoLabor}</h3>
          {subtitle && <p>{subtitle}</p>}
        </div>
        {badge}
      </header>

      <p className="job-desc">{job.especificacionLabor}</p>

      <ul className="job-chips">
        <li><i className="ti ti-calendar-event" />{formatShort(job.fechaTurno)}</li>
        <li><i className="ti ti-clock" />{job.horaInicio} – {job.horaFin}</li>
        {hours > 0 && <li><i className="ti ti-hourglass" />{formatHours(hours)}</li>}
      </ul>

      <footer className="job-footer">
        <div className="job-price">
          <strong>{money(job.valorServicioHora)}</strong>
          <span>por hora</span>
          {hours > 0 && <small>≈ {money(job.valorServicioHora * hours)} el turno</small>}
        </div>
        {actions && <div className="job-actions">{actions}</div>}
      </footer>
    </article>
  );
}

/** Fila compacta para listas resumen (dashboard). */
export function JobRow({ job, meta, to = "/ofertas" }: { job: JobPosting; meta: string; to?: string }) {
  const m = laborMeta(job.tipoLabor);
  return (
    <Link to={to} className={`job-row tone-${m.tone}`}>
      <div className="job-icon"><i className={`ti ${m.icon}`} /></div>
      <div className="job-row-text">
        <b>{job.tipoLabor}</b>
        <span>{meta}</span>
      </div>
      <strong className="job-row-price">{money(job.valorServicioHora)}<small>/h</small></strong>
      <i className="ti ti-chevron-right job-row-go" />
    </Link>
  );
}
