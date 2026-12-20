import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import Footer from "./Footer";
import CookieBanner from "./CookieBanner";

export default function LegalLayout({
  title,
  updatedAt,
  children,
}: {
  title: string;
  updatedAt: string;
  children: ReactNode;
}) {
  return (
    <div className="legal-page">
      <header className="legal-topbar">
        <Link className="logo legal-logo" to="/acceso">
          <span className="logo-icon"><i className="ti ti-home-2" /></span>
          <span>HomeFix</span>
        </Link>
        <Link to="/acceso" className="btn btn-outline btn-sm">
          <i className="ti ti-arrow-left" /> Volver
        </Link>
      </header>

      <main className="legal-main">
        <article className="legal-card">
          <p className="legal-eyebrow">Documento legal</p>
          <h1>{title}</h1>
          <p className="legal-updated">Última actualización: {updatedAt}</p>
          <div className="legal-content">{children}</div>
        </article>
      </main>

      <Footer />
      <CookieBanner />
    </div>
  );
}
