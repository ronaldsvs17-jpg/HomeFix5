import { Link } from "react-router-dom";
import { openCookieSettings } from "../utils/cookieConsent";

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <p className="site-footer-copy">© {year} HomeFix. Todos los derechos reservados.</p>
        <nav className="site-footer-links" aria-label="Enlaces legales">
          <Link to="/terminos">Términos y condiciones</Link>
          <Link to="/cookies">Política de cookies</Link>
          <Link to="/privacidad">Política de privacidad</Link>
          <button type="button" className="footer-link-btn" onClick={openCookieSettings}>
            Configurar cookies
          </button>
        </nav>
      </div>
    </footer>
  );
}
