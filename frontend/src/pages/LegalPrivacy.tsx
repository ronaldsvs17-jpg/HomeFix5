import { Link } from "react-router-dom";
import LegalLayout from "../components/LegalLayout";

export default function LegalPrivacy() {
  return (
    <LegalLayout title="Política de privacidad" updatedAt="19 de abril de 2026">
      <p>
        En <strong>HomeFix</strong> tratamos los datos personales con respeto y conforme a la normativa colombiana,
        en especial la <strong>Ley 1581 de 2012</strong>, el Decreto 1377 de 2013 y demás normas que las modifiquen o complementen.
      </p>

      <h2>1. Responsable del tratamiento</h2>
      <p>
        HomeFix es responsable del tratamiento de los datos personales recolectados a través de la plataforma.
        Para solicitudes relacionadas con datos personales, puedes usar los canales de soporte disponibles en HomeFix.
      </p>

      <h2>2. Datos que tratamos</h2>
      <ul>
        <li><strong>Identificación y contacto:</strong> nombre, apellido, tipo y número de documento, fecha de nacimiento, sexo, teléfono, correo y ubicación informada.</li>
        <li><strong>Cuenta y perfil:</strong> rol, contraseña almacenada en forma cifrada/hash, hoja de vida, empresa, habilidades y datos de perfil que el usuario decida publicar.</li>
        <li><strong>Uso de la plataforma:</strong> ofertas, postulaciones, turnos, calificaciones, reportes, mensajes y notificaciones.</li>
        <li><strong>Datos técnicos:</strong> información necesaria para seguridad, sesión y funcionamiento (por ejemplo, tokens de sesión y preferencia de cookies).</li>
      </ul>

      <h2>3. Finalidades</h2>
      <ul>
        <li>Crear y administrar cuentas de usuario.</li>
        <li>Permitir la publicación de ofertas, postulaciones y gestión de turnos.</li>
        <li>Facilitar la comunicación entre empleadores y empleados.</li>
        <li>Verificar identidad, prevenir fraude y garantizar seguridad.</li>
        <li>Atender solicitudes, reportes y soporte.</li>
        <li>Cumplir obligaciones legales y responder requerimientos de autoridad competente.</li>
      </ul>

      <h2>4. Autorización</h2>
      <p>
        Al registrarte y usar HomeFix, autorizas el tratamiento de tus datos para las finalidades descritas. Puedes revocar
        tu autorización cuando no exista un deber legal o contractual que exija conservar la información.
      </p>

      <h2>5. Derechos del titular</h2>
      <p>Como titular puedes:</p>
      <ul>
        <li>Conocer, actualizar y rectificar tus datos.</li>
        <li>Solicitar prueba de la autorización otorgada.</li>
        <li>Ser informado sobre el uso dado a tus datos.</li>
        <li>Presentar consultas y reclamos ante HomeFix.</li>
        <li>Solicitar la supresión de datos o revocar la autorización, cuando proceda.</li>
        <li>Presentar queja ante la Superintendencia de Industria y Comercio.</li>
      </ul>

      <h2>6. Conservación y seguridad</h2>
      <p>
        Conservamos los datos el tiempo necesario para cumplir las finalidades y obligaciones legales. Aplicamos medidas
        razonables de seguridad, como cifrado/hash de contraseñas, controles de acceso y validaciones de autenticación.
        Ningún sistema es infalible; también recomendamos proteger tus credenciales.
      </p>

      <h2>7. Encargados y transferencias</h2>
      <p>
        HomeFix puede usar proveedores tecnológicos (por ejemplo, infraestructura, base de datos o envío de correos) para
        operar la plataforma. Estos proveedores actúan bajo instrucciones de HomeFix y medidas de protección adecuadas.
      </p>

      <h2>8. Cookies</h2>
      <p>
        Usamos cookies/local storage necesarios para el funcionamiento y, solo si lo autorizas, preferencias opcionales.
        Puedes gestionar tu elección en la <Link to="/cookies">Política de cookies</Link> o desde “Configurar cookies”.
      </p>

      <h2>9. Cambios</h2>
      <p>
        Esta política puede actualizarse. La versión vigente estará disponible en esta página con su fecha de actualización.
      </p>
    </LegalLayout>
  );
}
