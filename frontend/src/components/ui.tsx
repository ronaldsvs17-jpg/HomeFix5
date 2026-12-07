import { useEffect, useRef, type ReactNode } from "react";
import type { BadgeTone } from "../utils/jobUi";

export function Badge({ tone = "ok", icon, children }: { tone?: BadgeTone; icon?: string; children: ReactNode }) {
  return (
    <span className={`badge badge-${tone}`}>
      {icon && <i className={`ti ${icon}`} />}
      {children}
    </span>
  );
}

export type NoticeState = { tone: "success" | "error" | "info"; text: string } | null;

const NOTICE_ICON = {
  success: "ti-circle-check",
  error: "ti-alert-circle",
  info: "ti-info-circle",
} as const;

/** Aviso flotante que se cierra solo a los 6 segundos. */
export function Notice({ notice, onClose }: { notice: NoticeState; onClose: () => void }) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => closeRef.current(), 6000);
    return () => window.clearTimeout(t);
  }, [notice]);

  if (!notice) return null;
  return (
    <div className={`notice notice-${notice.tone}`} role={notice.tone === "error" ? "alert" : "status"}>
      <i className={`ti ${NOTICE_ICON[notice.tone]}`} />
      <span>{notice.text}</span>
      <button type="button" className="notice-close" onClick={onClose} aria-label="Cerrar aviso">
        <i className="ti ti-x" />
      </button>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: string;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <div className="empty-icon"><i className={`ti ${icon}`} /></div>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}

export function SkeletonList({ rows = 3 }: { rows?: number }) {
  return (
    <div className="skeleton-list" aria-busy="true" aria-label="Cargando">
      {Array.from({ length: rows }, (_, i) => <div className="skeleton" key={i} />)}
    </div>
  );
}
