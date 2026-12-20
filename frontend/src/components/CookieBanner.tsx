import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  COOKIE_CONSENT_EVENT,
  OPEN_COOKIE_SETTINGS_EVENT,
  getCookieConsent,
  saveCookieConsent,
} from "../utils/cookieConsent";

export default function CookieBanner() {
  const [open, setOpen] = useState(false);
  const [showConfig, setShowConfig] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    const current = getCookieConsent();
    if (!current) {
      setOpen(true);
      setShowConfig(false);
      setAnalytics(false);
    } else {
      setAnalytics(current.analytics);
    }

    const onOpen = () => {
      const latest = getCookieConsent();
      setAnalytics(latest?.analytics ?? false);
      setShowConfig(true);
      setOpen(true);
    };
    const onChanged = () => {
      const latest = getCookieConsent();
      if (latest) setAnalytics(latest.analytics);
    };

    window.addEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
    window.addEventListener(COOKIE_CONSENT_EVENT, onChanged as EventListener);
    return () => {
      window.removeEventListener(OPEN_COOKIE_SETTINGS_EVENT, onOpen);
      window.removeEventListener(COOKIE_CONSENT_EVENT, onChanged as EventListener);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && getCookieConsent()) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!open) return null;

  const acceptAll = () => {
    saveCookieConsent(true);
    setOpen(false);
  };
  const onlyNecessary = () => {
    saveCookieConsent(false);
    setOpen(false);
  };
  const saveConfig = () => {
    saveCookieConsent(analytics);
    setOpen(false);
  };

  const hasExisting = getCookieConsent() !== null;

  return (
    <div className="cookie-banner-wrap" role="dialog" aria-modal="true" aria-label="Preferencias de cookies">
      <div className="cookie-banner">
        <div className="cookie-banner-copy">
          <div className="cookie-banner-icon"><i className="ti ti-cookie" /></div>
          <div>
            <p className="cookie-banner-title">Usamos cookies</p>
            <p className="cookie-banner-text">
              HomeFix usa cookies necesarias para que la plataforma funcione de forma segura. También puedes permitir
              cookies opcionales de preferencias/medición. Consulta la{" "}
              <Link to="/cookies" className="cookie-inline-link">Política de cookies</Link>.
            </p>
          </div>
        </div>

        {showConfig && (
          <div className="cookie-config" aria-label="Configuración de cookies">
            <label className="cookie-option">
              <span className="cookie-option-info">
                <b>Necesarias</b>
                <small>Sesión, seguridad y funcionamiento básico. Siempre activas.</small>
              </span>
              <input type="checkbox" checked disabled aria-label="Cookies necesarias (siempre activas)" />
            </label>
            <label className="cookie-option">
              <span className="cookie-option-info">
                <b>Preferencias y medición</b>
                <small>Nos ayudan a mejorar la experiencia. Hoy HomeFix no carga analítica de terceros.</small>
              </span>
              <input
                type="checkbox"
                checked={analytics}
                onChange={(e) => setAnalytics(e.target.checked)}
                aria-label="Permitir cookies de preferencias y medición"
              />
            </label>
          </div>
        )}

        <div className="cookie-banner-actions">
          {showConfig ? (
            <>
              <button type="button" className="btn btn-primary btn-sm" onClick={saveConfig}>Guardar preferencias</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={onlyNecessary}>Solo necesarias</button>
              {hasExisting && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>Cancelar</button>
              )}
            </>
          ) : (
            <>
              <button type="button" className="btn btn-primary btn-sm" onClick={acceptAll}>Aceptar todas</button>
              <button type="button" className="btn btn-outline btn-sm" onClick={onlyNecessary}>Solo necesarias</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowConfig(true)}>Configurar</button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
