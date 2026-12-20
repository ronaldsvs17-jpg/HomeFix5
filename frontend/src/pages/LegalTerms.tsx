import { Link } from "react-router-dom";
import LegalLayout from "../components/LegalLayout";

export default function LegalTerms() {
  return (
    <LegalLayout title="Términos y condiciones" updatedAt="19 de abril de 2026">
      <p>
        Estos Términos y Condiciones regulan el uso de <strong>HomeFix</strong>, una plataforma digital que facilita la
        conexión entre personas que ofrecen servicios del hogar (<strong>empleados/trabajadores</strong>) y personas que
        los solicitan (<strong>empleadores/contratistas</strong>). Al registrarte o usar HomeFix, aceptas estos términos.
      </p>

      <h2>1. Objeto de la plataforma</h2>
      <p>
        HomeFix actúa como intermediario tecnológico para publicar ofertas, postularse, gestionar turnos y facilitar la
        comunicación entre usuarios. HomeFix no es empleador, contratista, agencia de empleo ni parte de los acuerdos
        celebrados entre usuarios.
      </p>

      <h2>2. Registro y cuenta</h2>
      <ul>
        <li>Debes proporcionar información veraz, completa y actualizada.</li>
        <li>Solo pueden registrarse personas con capacidad legal para contratar y mayores de 18 años.</li>
        <li>Eres responsable de la confidencialidad de tus credenciales y de la actividad realizada con tu cuenta.</li>
        <li>El rol de administrador no está disponible para registro público y solo puede ser asignado por procesos internos autorizados.</li>
      </ul>

      <h2>3. Roles y uso permitido</h2>
      <ul>
        <li><strong>Empleador:</strong> puede publicar ofertas, revisar postulaciones, contratar y calificar según las funcionalidades disponibles.</li>
        <li><strong>Empleado:</strong> puede crear su perfil, postularse a ofertas, gestionar turnos y calificar según las funcionalidades disponibles.</li>
        <li>Queda prohibido usar la plataforma para fines ilegales, fraudulentos, engañosos o ajenos a servicios del hogar.</li>
      </ul>

      <h2>4. Ofertas, postulaciones y turnos</h2>
      <p>
        Los empleadores son responsables de la veracidad de sus ofertas (servicio, horario, ubicación, condiciones y pago).
        Los empleados son responsables de la veracidad de su perfil, experiencia y disponibilidad. Un acuerdo de servicio se
        entiende celebrado directamente entre empleador y empleado.
      </p>

      <h2>5. Cancelaciones y conducta</h2>
      <ul>
        <li>Los usuarios deben comunicar oportunamente cancelaciones o cambios de turno.</li>
        <li>Se prohíbe el acoso, la discriminación, la violencia, el spam, la suplantación y la publicación de contenido ilícito.</li>
        <li>HomeFix puede suspender o desactivar cuentas por incumplimiento, fraude, riesgo de seguridad o reportes válidos.</li>
      </ul>

      <h2>6. Responsabilidad</h2>
      <p>
        Cada usuario es responsable por la ejecución, calidad, seguridad, pagos, obligaciones laborales, tributarias o legales
        derivadas de los servicios acordados. HomeFix realiza esfuerzos razonables para mantener la plataforma disponible,
        pero no garantiza disponibilidad ininterrumpida ni la conducta de los usuarios.
      </p>

      <h2>7. Propiedad intelectual</h2>
      <p>
        La marca, diseño, software, textos, logos y elementos de HomeFix son propiedad de HomeFix o de sus licenciantes.
        Queda prohibida su reproducción o uso no autorizado.
      </p>

      <h2>8. Datos personales</h2>
      <p>
        El tratamiento de datos personales se rige por la <Link to="/privacidad">Política de Privacidad</Link>.
      </p>

      <h2>9. Modificaciones</h2>
      <p>
        HomeFix puede actualizar estos términos. La versión vigente será publicada en esta página con su fecha de actualización.
      </p>

      <h2>10. Contacto</h2>
      <p>
        Para consultas sobre estos términos, utiliza los canales de soporte disponibles dentro de HomeFix.
      </p>
    </LegalLayout>
  );
}
