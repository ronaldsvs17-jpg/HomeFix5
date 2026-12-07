import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import { JobRow } from "../components/JobCard";
import { Badge, EmptyState, SkeletonList } from "../components/ui";
import ShiftsChart from "../components/ShiftsChart";
import { useAuth } from "../context/AuthContext";
import { useJobs } from "../context/JobsContext";
import { STATUS_META, closingInfo, esTurnoConfirmado, formatLong, hoursBetween, isAvailable, money, plural } from "../utils/jobUi";

/** Dashboard principal: resumen según el rol y accesos rápidos. */
export default function Dashboard() {
  const { user } = useAuth();
  const { jobs, appliedJobIds, discardedJobIds, misPostulaciones, loading } = useJobs();
  if (!user) return null;

  const isEmployer = user.rol === "empleador";

  const appPay = (app: (typeof misPostulaciones)[number]) =>
    Math.max(0, hoursBetween(app.hora_inicio.slice(0, 5), app.hora_fin.slice(0, 5))) *
    Number(app.valor_servicio_hora);
  const confirmedApps = misPostulaciones.filter(a => esTurnoConfirmado(a.estado_contratacion));
  const finishedApps = misPostulaciones.filter(a => a.estado_contratacion === "FINALIZADO");
  const confirmedIncome = confirmedApps.reduce((sum, a) => sum + appPay(a), 0);
  const completedIncome = finishedApps.reduce((sum, a) => sum + appPay(a), 0);

  const mine = jobs.filter(j => j.idUsuario === user.id);
  const mineOpen = mine.filter(j => j.estadoTurno === "publicada");
  const avgPay = mine.length ? mine.reduce((sum, j) => sum + j.valorServicioHora, 0) / mine.length : 0;
  const shiftHours = (job: typeof jobs[number]) => {
    const [sh, sm] = job.horaInicio.split(":").map(Number);
    const [eh, em] = job.horaFin.split(":").map(Number);
    return Math.max(0, (eh * 60 + em - sh * 60 - sm) / 60);
  };
  const trackedJobs = isEmployer ? mineOpen : jobs.filter(j => appliedJobIds.has(j.id));
  const trackedHours = trackedJobs.reduce((sum, job) => sum + shiftHours(job), 0);
  const estimatedValue = trackedJobs.reduce((sum, job) => sum + shiftHours(job) * job.valorServicioHora, 0);

  const available = jobs
    .filter(j => isAvailable(j, discardedJobIds))
    .sort((a, b) => a.fechaCierre.localeCompare(b.fechaCierre));

  const recentMine = [...mine].sort((a, b) => b.fechaCreacion.localeCompare(a.fechaCreacion)).slice(0, 4);
  const upcoming = available.slice(0, 4);

  return (
    <Layout>
      <section className="hero">
        <div className="hero-copy">
          <Badge tone="soon" icon={isEmployer ? "ti-building-store" : "ti-tool"}>
            {isEmployer ? "Cuenta de empleador" : "Cuenta de trabajador"}
          </Badge>
          <h1>Hola, {user.nombre}</h1>
          <p>
            {isEmployer
              ? mineOpen.length > 0
                ? `Tienes ${plural(mineOpen.length, "oferta abierta", "ofertas abiertas")}. Publica otra y recibe postulaciones.`
                : "Publica tu primera oferta y empieza a recibir postulaciones."
              : available.length > 0
                ? `Hay ${plural(available.length, "oferta abierta", "ofertas abiertas")} esperando tu postulación.`
                : "Hoy no hay ofertas abiertas. Vuelve pronto, publicamos nuevas cada día."}
          </p>
          <div className="hero-actions">
            {isEmployer ? (
              <Link to="/ofertas?nueva=1" className="btn btn-sun"><i className="ti ti-plus" /> Crear oferta</Link>
            ) : (
              <Link to="/ofertas" className="btn btn-sun"><i className="ti ti-search" /> Buscar ofertas</Link>
            )}
            <Link to="/perfil" className="btn btn-glass">Mi perfil</Link>
          </div>
        </div>
        <i className="ti ti-home-2 hero-art" aria-hidden="true" />
      </section>

      <div className="stats-row">
        {isEmployer ? (
          <>
            <Stat n={String(mine.length)} l="Ofertas publicadas" icon="ti-briefcase" tone="mint" />
            <Stat n={String(mineOpen.length)} l="Abiertas ahora" icon="ti-door-enter" />
            <Stat n={mine.length ? money(avgPay) : "—"} l="Pago promedio por hora" icon="ti-cash" tone="sun" />
          </>
        ) : (
          <>
            <Stat n={String(available.length)} l="Ofertas disponibles" icon="ti-search" tone="mint" />
            <Stat n={String(appliedJobIds.size)} l="Postulaciones enviadas" icon="ti-send" />
            <Stat n={String(confirmedApps.length)} l="Turnos confirmados" icon="ti-calendar-check" />
            <Stat n={confirmedIncome ? money(confirmedIncome) : "—"} l="Ingreso estimado" icon="ti-cash" tone="sun" />
          </>
        )}
      </div>

      <div className="dash-grid">
        <section className="content-card">
          <div className="section-header">
            <h2>{isEmployer ? "Tus últimas ofertas" : "Próximas a cerrar"}</h2>
            <Link to="/ofertas" className="link-more">Ver todas <i className="ti ti-arrow-right" /></Link>
          </div>

          {loading && jobs.length === 0 ? (
            <SkeletonList />
          ) : isEmployer ? (
            recentMine.length === 0 ? (
              <EmptyState
                icon="ti-clipboard-plus"
                title="Aún no has publicado ofertas"
                text="Describe el trabajo, el horario y el pago por hora. Los trabajadores podrán postularse."
                action={<Link to="/ofertas?nueva=1" className="btn btn-primary btn-sm">Crear mi primera oferta</Link>}
              />
            ) : (
              <div className="job-list">
                {recentMine.map(job => (
                  <JobRow
                    key={job.id}
                    job={job}
                    meta={`${STATUS_META[job.estadoTurno].label} · turno el ${formatLong(job.fechaTurno)}`}
                  />
                ))}
              </div>
            )
          ) : upcoming.length === 0 ? (
            <EmptyState
              icon="ti-search-off"
              title="No hay ofertas disponibles"
              text="Cuando un empleador publique una oferta nueva, la verás aquí."
            />
          ) : (
            <div className="job-list">
              {upcoming.map(job => (
                <JobRow
                  key={job.id}
                  job={job}
                  meta={appliedJobIds.has(job.id) ? "Ya te postulaste" : closingInfo(job.fechaCierre).text}
                />
              ))}
            </div>
          )}
        </section>

        <aside className="content-card activity-card">
          <div className="activity-title"><span className="activity-icon"><i className="ti ti-chart-bar" /></span><div><h2>{isEmployer ? "Resumen de tus turnos" : "Tu actividad laboral"}</h2><p>Datos calculados con tus ofertas</p></div></div>
          <div className="activity-totals">
            <div className="activity-total"><strong>{trackedHours.toLocaleString("es-CO", { maximumFractionDigits: 1 })} h</strong><span>{isEmployer ? "Horas en turnos abiertos" : "Horas postuladas"}</span></div>
            <div className="activity-total"><strong>{trackedJobs.length ? money(estimatedValue) : "—"}</strong><span>{isEmployer ? "Pago estimado" : "Ingreso potencial"}</span></div>
          </div>
          <div className="activity-chart-head"><span>Horas por turno</span><small>{isEmployer ? "Turnos abiertos" : "Tus postulaciones"}</small></div>
          <ShiftsChart jobs={trackedJobs} />
          <p className="activity-note">{isEmployer ? "Estimación basada en el pago por hora y la duración de tus ofertas abiertas." : `Confirmado: ${money(confirmedIncome)} · Completado: ${money(completedIncome)}. Es un valor estimado según el pago por hora y la duración del turno.`}</p>
          <Link to="/perfil" className="btn btn-outline btn-sm">Ver mi perfil</Link>
        </aside>
      </div>
    </Layout>
  );
}

function Stat({ n, l, icon, tone }: { n: string; l: string; icon: string; tone?: "mint" | "sun" }) {
  return (
    <div className={`stat-card ${tone ? `stat-${tone}` : ""}`}>
      <div className="stat-icon"><i className={`ti ${icon}`} /></div>
      <div className="stat-text">
        <strong>{n}</strong>
        <span>{l}</span>
      </div>
    </div>
  );
}
