import { useEffect, useMemo, useState } from "react";
import Layout from "../components/Layout";
import { JobCard } from "../components/JobCard";
import { Badge, EmptyState, Notice, SkeletonList, type NoticeState } from "../components/ui";
import { useJobs } from "../context/JobsContext";
import {
  APPLICATION_STATUS_ORDER,
  applicationStatusMeta,
  closingInfo,
  esTurnoConfirmado,
  formatHours,
  formatLong,
  hoursBetween,
  isAvailable,
  money,
  type ApplicationStatus,
} from "../utils/jobUi";
import type { MiPostulacionPayload } from "../services/jobsService";

type AppFilter = "todos" | ApplicationStatus;

const horasDe = (app: MiPostulacionPayload) =>
  Math.max(0, hoursBetween(app.hora_inicio.slice(0, 5), app.hora_fin.slice(0, 5)));

const pagoDe = (app: MiPostulacionPayload) =>
  horasDe(app) * Number(app.valor_servicio_hora);

/** TRABAJADOR: sus postulaciones, turnos confirmados, ingresos y ofertas. */
export default function WorkerOffers() {
  const { jobs, appliedJobIds, discardedJobIds, misPostulaciones, applyToJob, discardJob, refresh, loading } = useJobs();
  const [notice, setNotice] = useState<NoticeState>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [labor, setLabor] = useState("Todas");
  const [minRate, setMinRate] = useState("");
  const [maxRate, setMaxRate] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [zone, setZone] = useState("");
  const [appFilter, setAppFilter] = useState<AppFilter>("todos");

  // Al entrar a la vista se vuelven a pedir las postulaciones para reflejar
  // los cambios de estado que haya hecho el empleador.
  useEffect(() => { refresh(); }, [refresh]);

  const available = useMemo(
    () =>
      jobs
        .filter(j => isAvailable(j, discardedJobIds))
        .sort((a, b) => a.fechaCierre.localeCompare(b.fechaCierre)),
    [jobs, discardedJobIds]
  );

  const labors = useMemo(() => {
    const counts = new Map<string, number>();
    available.forEach(j => counts.set(j.tipoLabor, (counts.get(j.tipoLabor) ?? 0) + 1));
    return [...counts.entries()];
  }, [available]);

  // ── Mis postulaciones ──────────────────────────────────────────────
  const appCounts = useMemo(() => {
    const counts: Record<AppFilter, number> = {
      todos: misPostulaciones.length,
      PENDIENTE: 0,
      EN_PROCESO: 0,
      CONTRATADO: 0,
      FINALIZADO: 0,
      CANCELADO: 0,
    };
    misPostulaciones.forEach(a => {
      const key = (a.estado_contratacion || "PENDIENTE") as ApplicationStatus;
      counts[key] += 1;
    });
    return counts;
  }, [misPostulaciones]);

  const confirmedApps = useMemo(
    () => misPostulaciones.filter(a => esTurnoConfirmado(a.estado_contratacion)),
    [misPostulaciones]
  );
  const finishedApps = useMemo(
    () => misPostulaciones.filter(a => a.estado_contratacion === "FINALIZADO"),
    [misPostulaciones]
  );
  const estimatedIncome = confirmedApps.reduce((sum, a) => sum + pagoDe(a), 0);
  const completedIncome = finishedApps.reduce((sum, a) => sum + pagoDe(a), 0);

  const appByJobId = useMemo(() => {
    const map = new Map<string, MiPostulacionPayload>();
    misPostulaciones.forEach(a => map.set(String(a.id_postulacion_turno), a));
    return map;
  }, [misPostulaciones]);

  const visibleApps =
    appFilter === "todos"
      ? misPostulaciones
      : misPostulaciones.filter(
          a => ((a.estado_contratacion || "PENDIENTE") as ApplicationStatus) === appFilter
        );

  // ── Ofertas disponibles ────────────────────────────────────────────
  const q = query.trim().toLowerCase();
  const zoneQ = zone.trim().toLowerCase();
  const minR = minRate ? Number(minRate) : null;
  const maxR = maxRate ? Number(maxRate) : null;

  const visible = available.filter(j => {
    if (labor !== "Todas" && j.tipoLabor !== labor) return false;
    if (q && !`${j.tipoLabor} ${j.especificacionLabor}`.toLowerCase().includes(q)) return false;
    if (minR !== null && !Number.isNaN(minR) && j.valorServicioHora < minR) return false;
    if (maxR !== null && !Number.isNaN(maxR) && j.valorServicioHora > maxR) return false;
    if (dateFrom && j.fechaTurno < dateFrom) return false;
    if (dateTo && j.fechaTurno > dateTo) return false;
    if (zoneQ && !`${j.especificacionLabor}`.toLowerCase().includes(zoneQ)) return false;
    return true;
  });

  const apply = async (id: string) => {
    setPendingId(id);
    try {
      const r = await applyToJob(id);
      setNotice({ tone: r.ok ? "success" : "error", text: r.message });
    } finally {
      setPendingId(null);
    }
  };

  const discard = (id: string, tipo: string) => {
    discardJob(id);
    setNotice({ tone: "info", text: `Descartaste la oferta de ${tipo.toLowerCase()}. No volverás a verla.` });
  };

  const clearFilters = () => {
    setQuery("");
    setLabor("Todas");
    setMinRate("");
    setMaxRate("");
    setDateFrom("");
    setDateTo("");
    setZone("");
  };

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1>Mi trabajo</h1>
          <p className="section-sub">Sigue tus postulaciones, tus turnos confirmados y encuentra nuevas ofertas.</p>
        </div>
        <Badge tone="ok" icon="ti-briefcase">{available.length} ofertas abiertas</Badge>
      </div>

      <Notice notice={notice} onClose={() => setNotice(null)} />

      {misPostulaciones.length > 0 && (
        <section className="content-card my-apps-card">
          <div className="section-header">
            <h2>Mis postulaciones</h2>
            <span className="muted">{misPostulaciones.length} en total</span>
          </div>

          <div className="earnings-row">
            <div className="earning-card">
              <span>Ingreso estimado</span>
              <strong>{money(estimatedIncome)}</strong>
              <small>Turnos contratados / en proceso</small>
            </div>
            <div className="earning-card earning-done">
              <span>Completado</span>
              <strong>{money(completedIncome)}</strong>
              <small>Turnos finalizados</small>
            </div>
          </div>

          {confirmedApps.length > 0 && (
            <div className="confirmed-shifts">
              <div className="confirmed-title">
                <i className="ti ti-calendar-check" /> Mis turnos confirmados <span>{confirmedApps.length}</span>
              </div>
              <ul>
                {confirmedApps.map(app => {
                  const meta = applicationStatusMeta(app.estado_contratacion);
                  return (
                    <li key={app.id_postulado}>
                      <div>
                        <b>{app.tipo_labor}</b>
                        <span>
                          {formatLong(app.fecha_turno)} · {app.hora_inicio.slice(0, 5)}–{app.hora_fin.slice(0, 5)}
                        </span>
                      </div>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          <div className="chips app-filter-chips" role="group" aria-label="Filtrar mis postulaciones por estado">
            <button
              type="button"
              className={`chip ${appFilter === "todos" ? "active" : ""}`}
              onClick={() => setAppFilter("todos")}
            >
              Todas <small>{appCounts.todos}</small>
            </button>
            {APPLICATION_STATUS_ORDER.map(estado => (
              <button
                type="button"
                key={estado}
                className={`chip ${appFilter === estado ? "active" : ""}`}
                onClick={() => setAppFilter(estado)}
              >
                {applicationStatusMeta(estado).label} <small>{appCounts[estado]}</small>
              </button>
            ))}
          </div>

          {visibleApps.length === 0 ? (
            <p className="applicants-empty">No tienes postulaciones en este estado.</p>
          ) : (
            <div className="my-apps-list">
              {visibleApps.map(app => <MyApplicationCard key={app.id_postulado} app={app} />)}
            </div>
          )}
        </section>
      )}

      <div className="page-header offers-subheader">
        <div>
          <h2>Ofertas disponibles</h2>
          <p className="section-sub">Filtra por oficio, tarifa, fecha o zona y postúlate.</p>
        </div>
      </div>

      {available.length > 0 && (
        <>
          <div className="toolbar">
            <label className="search">
              <i className="ti ti-search" />
              <input
                type="search"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Busca por oficio o descripción"
                aria-label="Buscar ofertas"
              />
            </label>
            <div className="chips" role="group" aria-label="Filtrar por oficio">
              <button type="button" className={`chip ${labor === "Todas" ? "active" : ""}`} onClick={() => setLabor("Todas")}>
                Todas <small>{available.length}</small>
              </button>
              {labors.map(([name, count]) => (
                <button
                  type="button"
                  key={name}
                  className={`chip ${labor === name ? "active" : ""}`}
                  onClick={() => setLabor(name)}
                >
                  {name} <small>{count}</small>
                </button>
              ))}
            </div>
          </div>

          <div className="filters-bar">
            <div className="field">
              <label>Tarifa mín. ($/h)</label>
              <input type="number" min={0} value={minRate} onChange={e => setMinRate(e.target.value)} placeholder="0" />
            </div>
            <div className="field">
              <label>Tarifa máx. ($/h)</label>
              <input type="number" min={0} value={maxRate} onChange={e => setMaxRate(e.target.value)} placeholder="999999" />
            </div>
            <div className="field">
              <label>Turno desde</label>
              <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
            </div>
            <div className="field">
              <label>Turno hasta</label>
              <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
            </div>
            <div className="field">
              <label>Ubicación / zona</label>
              <input type="text" value={zone} onChange={e => setZone(e.target.value)} placeholder="Barrio o zona" />
            </div>
            <button type="button" className="btn btn-outline btn-sm" onClick={clearFilters}>
              Limpiar filtros
            </button>
          </div>
        </>
      )}

      {loading && available.length === 0 ? (
        <SkeletonList rows={3} />
      ) : visible.length === 0 ? (
        <EmptyState
          icon="ti-search-off"
          title="Sin resultados"
          text={available.length === 0 ? "No hay ofertas abiertas por ahora." : "Prueba otros filtros o limpia la búsqueda."}
        />
      ) : (
        <div className="job-grid">
          {visible.map(job => {
            const applied = appliedJobIds.has(job.id);
            const appliedApp = appByJobId.get(job.id);
            const appliedMeta = appliedApp ? applicationStatusMeta(appliedApp.estado_contratacion) : null;
            const close = closingInfo(job.fechaCierre);
            return (
              <JobCard
                key={job.id}
                job={job}
                subtitle={close.text}
                badge={
                  applied ? (
                    <Badge tone={appliedMeta?.tone ?? "ok"}>{appliedMeta?.label ?? "Postulado"}</Badge>
                  ) : undefined
                }
                actions={
                  applied ? (
                    <span className="muted">
                      {appliedMeta ? `Estado: ${appliedMeta.label}` : "Ya te postulaste"}
                    </span>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={pendingId === job.id}
                        onClick={() => apply(job.id)}
                      >
                        {pendingId === job.id ? "Enviando…" : "Postularme"}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => discard(job.id, job.tipoLabor)}
                      >
                        Descartar
                      </button>
                    </>
                  )
                }
              />
            );
          })}
        </div>
      )}
    </Layout>
  );
}

function MyApplicationCard({ app }: { app: MiPostulacionPayload }) {
  const meta = applicationStatusMeta(app.estado_contratacion);
  const hours = horasDe(app);
  const pay = pagoDe(app);

  return (
    <article className="my-app-card">
      <div className="my-app-top">
        <div className="my-app-title">
          <h3>{app.tipo_labor}</h3>
          <p>
            Turno el {formatLong(app.fecha_turno)} · {app.hora_inicio.slice(0, 5)}–{app.hora_fin.slice(0, 5)}
          </p>
        </div>
        <Badge tone={meta.tone}>{meta.label}</Badge>
      </div>
      {app.especificacion_labor && <p className="my-app-desc">{app.especificacion_labor}</p>}
      <div className="my-app-foot">
        <span><i className="ti ti-cash" /> {money(Number(app.valor_servicio_hora))}/h</span>
        {hours > 0 && <span><i className="ti ti-hourglass" /> {formatHours(hours)}</span>}
        {hours > 0 && <strong>≈ {money(pay)}</strong>}
        <span className="my-app-applied">Postulaste el {formatLong(app.fecha_postulacion)}</span>
      </div>
    </article>
  );
}
