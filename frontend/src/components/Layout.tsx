import { Link, useLocation, useNavigate } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth } from "../context/AuthContext";
import { useJobs } from "../context/JobsContext";
import { useTheme } from "../context/ThemeContext";
import { isAvailable } from "../utils/jobUi";
import Footer from "./Footer";
import CookieBanner from "./CookieBanner";

export default function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { jobs, discardedJobIds } = useJobs();
  const { theme, toggleTheme } = useTheme();
  const nav = useNavigate();
  const loc = useLocation();

  const isEmployer = user?.rol === "empleador";
  const initials = ((user?.nombre?.[0] || "H") + (user?.apellido?.[0] || "")).toUpperCase();
  const roleLabel = isEmployer ? "Empleador" : "Trabajador";

  const offersCount = isEmployer
    ? jobs.filter(j => j.idUsuario === user?.id).length
    : jobs.filter(j => isAvailable(j, discardedJobIds)).length;

  const today = new Date().toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" });

  const item = (path: string, icon: string, label: string, count?: number) => (
    <Link
      to={path}
      className={`nav-item ${loc.pathname === path ? "active" : ""}`}
      aria-current={loc.pathname === path ? "page" : undefined}
    >
      <i className={`ti ${icon}`} />
      <span className="nav-text">{label}</span>
      {count !== undefined && count > 0 && <span className="nav-count">{count}</span>}
    </Link>
  );

  const offersLabel = isEmployer ? "Mis ofertas" : "Ofertas";
  const exit = () => { logout(); nav("/acceso"); };

  return (
    <div className={`app role-${user?.rol || "trabajador"}`}>
      <aside className="sidebar">
        <Link className="logo" to="/inicio">
          <span className="logo-icon"><i className="ti ti-home-2" /></span>
          <span>HomeFix</span>
        </Link>

        <nav className="nav" aria-label="Navegación principal">
          <div className="nav-label">Menú</div>
          {item("/inicio", "ti-layout-dashboard", "Inicio")}
          {item("/ofertas", "ti-briefcase", offersLabel, offersCount)}
          {item("/perfil", "ti-user-circle", "Mi perfil")}
        </nav>

        <div className="sidebar-footer">
          <button className="user-card" onClick={() => nav("/perfil")} aria-label="Ir a mi perfil">
            <span className="avatar">{initials}</span>
            <span className="user-card-text">
              <b>{user?.nombre} {user?.apellido}</b>
              <small>{roleLabel}</small>
            </span>
          </button>
          <button className="logout" onClick={exit}>
            <i className="ti ti-logout" /> Cerrar sesión
          </button>
        </div>
      </aside>

      <div className="shell">
        <header className="topbar">
          <Link className="logo logo-mobile" to="/inicio">
            <span className="logo-icon"><i className="ti ti-home-2" /></span>
            <span>HomeFix</span>
          </Link>
          <span className="topbar-date">{today}</span>
          <div className="topbar-right">
            <button
              type="button"
              className="theme-toggle"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
              title={theme === "dark" ? "Modo claro" : "Modo oscuro"}
            >
              <i className={`ti ${theme === "dark" ? "ti-sun" : "ti-moon"}`} />
            </button>
            {isEmployer && (
              <Link to="/ofertas?nueva=1" className="btn btn-primary btn-sm">
                <i className="ti ti-plus" /> Crear oferta
              </Link>
            )}
            <button className="avatar avatar-btn topbar-avatar" onClick={() => nav("/perfil")} aria-label="Ir a mi perfil">
              {initials}
            </button>
          </div>
        </header>

        <main className="main">{children}</main>
        <Footer />
      </div>

      <nav className="mobile-nav" aria-label="Navegación principal móvil">
        {item("/inicio", "ti-layout-dashboard", "Inicio")}
        {item("/ofertas", "ti-briefcase", isEmployer ? "Mis ofertas" : "Ofertas", offersCount)}
        {item("/perfil", "ti-user-circle", "Perfil")}
      </nav>

      <CookieBanner />
    </div>
  );
}
