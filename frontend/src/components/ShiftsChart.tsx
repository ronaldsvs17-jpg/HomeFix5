import type { JobPosting } from "../types/Job";
import { formatShort, hoursBetween, money } from "../utils/jobUi";

const MAX_BARS = 6;

/** Gráfica de barras (SVG, sin librerías): horas de cada turno, ordenados por fecha. */
export default function ShiftsChart({ jobs }: { jobs: JobPosting[] }) {
  const data = [...jobs]
    .sort((a, b) => a.fechaTurno.localeCompare(b.fechaTurno))
    .slice(0, MAX_BARS)
    .map(j => {
      const h = Math.max(0, hoursBetween(j.horaInicio, j.horaFin));
      return { id: j.id, fecha: j.fechaTurno, labor: j.tipoLabor, horas: h, valor: h * j.valorServicioHora };
    });

  if (data.length === 0) {
    return (
      <div className="shifts-chart-empty">
        <i className="ti ti-chart-bar-off" />
        <span>Aún no hay turnos para graficar</span>
      </div>
    );
  }

  const W = 320, H = 190;
  const padL = 30, padR = 8, padT = 14, padB = 40;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const maxH = Math.max(...data.map(d => d.horas), 1);
  const top = Math.ceil(maxH / 2) * 2 || 2;
  const ticks = [0, top / 2, top];
  const slot = innerW / data.length;
  const barW = Math.min(34, slot * 0.6);

  return (
    <div className="shifts-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Horas por turno">
        <defs>
          <linearGradient id="shiftBar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34D399" />
            <stop offset="100%" stopColor="#078055" />
          </linearGradient>
        </defs>

        {ticks.map(t => {
          const y = padT + innerH - (t / top) * innerH;
          return (
            <g key={t}>
              <line x1={padL} x2={W - padR} y1={y} y2={y} stroke="#e3ece7" strokeDasharray={t === 0 ? undefined : "3 4"} />
              <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9" fill="#7A8E85">{t}h</text>
            </g>
          );
        })}

        {data.map((d, i) => {
          const h = (d.horas / top) * innerH;
          const x = padL + slot * i + (slot - barW) / 2;
          const y = padT + innerH - h;
          const label = formatShort(d.fecha).split(",")[0].replace(/^\w+\s/, "");
          return (
            <g key={d.id}>
              <title>{`${d.labor} · ${formatShort(d.fecha)} · ${d.horas.toLocaleString("es-CO", { maximumFractionDigits: 1 })} h · ${money(d.valor)}`}</title>
              <rect x={x} y={y} width={barW} height={Math.max(h, 2)} rx="6" fill="url(#shiftBar)" />
              <text x={x + barW / 2} y={y - 4} textAnchor="middle" fontSize="10" fontWeight="700" fill="#087653">
                {d.horas.toLocaleString("es-CO", { maximumFractionDigits: 1 })}
              </text>
              <text x={x + barW / 2} y={H - 22} textAnchor="middle" fontSize="9" fill="#4F645B">
                {formatShort(d.fecha).replace(/^\S+,?\s/, "")}
              </text>
              <text x={x + barW / 2} y={H - 10} textAnchor="middle" fontSize="8.5" fill="#7A8E85">
                {d.labor.length > 9 ? `${d.labor.slice(0, 8)}…` : d.labor}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
