import { Link } from "react-router-dom";
import LegalLayout from "../components/LegalLayout";
import { openCookieSettings } from "../utils/cookieConsent";

export default function LegalCookies() {
  return (
    <LegalLayout title="Política de cookies" updatedAt="19 de abril de 2026">
      <p>
        Esta política explica cómo <strong>HomeFix</strong> utiliza cookies y tecnologías similares (como almacenamiento local
        del navegador) para operar la plataforma y recordar tus preferencias.
      </p>

      <h2>1. Qué son</h2>
      <p>
        Las cookies son pequeños datos que un sitio web guarda en tu navegador. También usamos almacenamiento local para
        conservar preferencias de forma similar.
      </p>

      <h2>2. Tipos que usamos</h2>
      <ul>
        <li>
          <strong>Necesarias (siempre activas):</strong> permiten iniciar sesión, mantener la seguridad, recordar el estado
          básico de la aplicación y guardar tu elección de cookies. Sin estas, HomeFix no funciona correctamente.
        </li>
        <li>
          <strong>Preferencias y medición (opcionales):</strong> permiten mejorar la experiencia. Actualmente HomeFix no
          carga herramientas de analítica de terceros; si en el futuro se integran, solo se activarán cuando lo aceptes.
        </li>
      </ul>

      <h2>3. Tu elección</h2>
      <p>
        Puedes aceptar todas, aceptar solo las necesarias o configurar tu preferencia. Tu decisión se guarda en este navegador
        y puedes cambiarla en cualquier momento.
      </p>
      <p>
        <button type="button" className="btn btn-primary btn-sm" onClick={openCookieSettings}>
          <i className="ti ti-cookie" /> Configurar cookies
        </button>
      </p>

      <h2>4. Cómo eliminarlas</h2>
      <p>
        También puedes borrar cookies y datos del sitio desde la configuración de tu navegador. Si borras la preferencia,
        HomeFix volverá a mostrar el aviso para que elijas nuevamente.
      </p>

      <h2>5. Más información</h2>
      <p>
        Para conocer cómo tratamos tus datos personales, consulta la <Link to="/privacidad">Política de privacidad</Link>.
      </p>
    </LegalLayout>
  );
}
