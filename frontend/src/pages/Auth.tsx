import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { Role } from "../types/User";
import Footer from "../components/Footer";
import CookieBanner from "../components/CookieBanner";

const empty = {
  nombre: "",
  apellido: "",
  tipoDocumento: "CC",
  documento: "",
  fechaNacimiento: "",
  sexo: "",
  telefono: "",
  correo: "",
  ciudad: "",
  localidad: "",
  barrio: "",
  direccion: "",
  rol: "trabajador" as Role,
  password: ""
};

const today = new Date().toISOString().slice(0, 10);
const minBirthDate = (() => {
  const d = new Date();
  d.setFullYear(d.getFullYear() - 18);
  return d.toISOString().slice(0, 10);
})();

const BOGOTA_LOCALIDADES = [
  "Usaquén",
  "Chapinero",
  "Santa Fe",
  "San Cristóbal",
  "Usme",
  "Tunjuelito",
  "Bosa",
  "Kennedy",
  "Fontibón",
  "Engativá",
  "Suba",
  "Barrios Unidos",
  "Teusaquillo",
  "Los Mártires",
  "Antonio Nariño",
  "Puente Aranda",
  "La Candelaria",
  "Rafael Uribe Uribe",
  "Ciudad Bolívar",
  "Sumapaz",
];

const normalizeSpaces = (value: string) => value.replace(/\s+/g, " ").trim();
const validName = (value: string) => /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]{2,50}$/.test(normalizeSpaces(value));
const validDigits = (value: string, min: number, max: number) => new RegExp(`^\\d{${min},${max}}$`).test(value.replace(/\s+/g, ""));

export default function Auth() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [form, setForm] = useState(empty);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState("");
  const [msgKind, setMsgKind] = useState<"error" | "success">("error");
  const [confirmPassword, setConfirmPassword] = useState("");

  // Registro en dos pasos: formulario -> código de seguridad por correo.
  const [step, setStep] = useState<"form" | "verify">("form");
  const [pendingEmail, setPendingEmail] = useState("");
  const [pendingData, setPendingData] = useState<typeof form | null>(null);
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  const { register, verifyRegistration, resendVerification, login } = useAuth();
  const nav = useNavigate();

  useEffect(() => {
    if (resendIn <= 0) return;
    const id = setTimeout(() => setResendIn((v) => Math.max(0, v - 1)), 1000);
    return () => clearTimeout(id);
  }, [resendIn]);

  const set = (k: keyof typeof form, v: string | number) => {
    setForm(f => ({
      ...f,
      [k]: v
    }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setMsgKind("error");

    if (mode === "login") {
      const r = await login(email, password);

      if (r.ok) {
        nav("/inicio");
      } else {
        setMsg(r.message);
      }

      return;
    }

    if (
      !form.nombre.trim() || !form.apellido.trim() || !form.tipoDocumento ||
      !form.documento.trim() || !form.fechaNacimiento || !form.sexo ||
      !form.telefono.trim() || !form.correo.trim() || !form.ciudad ||
      (form.ciudad === "Bogotá" && !form.localidad) ||
      !form.barrio.trim() || !form.direccion.trim() || !form.password
    ) {
      setMsg("Completa todos los datos personales y no dejes ningún campo vacío.");
      return;
    }

    if (!validName(form.nombre) || !validName(form.apellido)) {
      setMsg("Nombre y apellido deben tener entre 2 y 50 caracteres y solo contener letras, espacios, apóstrofes o guiones.");
      return;
    }

    if (!validDigits(form.documento, 6, 15)) {
      setMsg("El número de documento debe contener entre 6 y 15 dígitos.");
      return;
    }

    if (!validDigits(form.telefono, 7, 15)) {
      setMsg("El teléfono debe contener entre 7 y 15 dígitos.");
      return;
    }

    if (form.fechaNacimiento > minBirthDate || form.fechaNacimiento > today) {
      setMsg("Debes tener al menos 18 años para crear una cuenta.");
      return;
    }

    if (form.direccion.trim().length < 5 || form.barrio.trim().length < 2) {
      setMsg("La dirección debe tener al menos 5 caracteres y el barrio al menos 2.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.correo.trim())) {
      setMsg("Ingresa un correo electrónico válido.");
      return;
    }

    const passwordStrong =
      form.password.length >= 8 && /[a-z]/.test(form.password) &&
      /[A-Z]/.test(form.password) && /\d/.test(form.password) &&
      /[^A-Za-z0-9]/.test(form.password);
    if (!passwordStrong) {
      setMsg("La contraseña debe tener 8+ caracteres, mayúscula, minúscula, número y carácter especial.");
      return;
    }

    if (form.password !== confirmPassword) {
      setMsg("Las contraseñas no coinciden.");
      return;
    }

    const data = {
      ...form,
      localidad: form.ciudad === "Bogotá" ? form.localidad : ""
    };

    const r = await register(data);

    if (r.ok) {
      // La cuenta aún no existe: mostramos el paso del código de seguridad.
      setPendingData(data);
      setPendingEmail(form.correo.trim().toLowerCase());
      setCode("");
      setMsgKind("success");
      setMsg(r.message);
      setResendIn(60);
      setStep("verify");
    } else {
      setMsgKind("error");
      setMsg(r.message);
    }
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingData) {
      setStep("form");
      return;
    }

    const cleanCode = code.replace(/\D/g, "").slice(0, 6);
    if (cleanCode.length !== 6) {
      setMsgKind("error");
      setMsg("Ingresa el código de 6 dígitos que enviamos a tu correo.");
      return;
    }

    setVerifying(true);
    setMsg("");
    const r = await verifyRegistration(pendingEmail, cleanCode, pendingData);
    setVerifying(false);

    if (r.ok) {
      nav("/inicio");
    } else {
      setMsgKind("error");
      setMsg(r.message);
    }
  };

  const resendCode = async () => {
    if (resendIn > 0 || !pendingEmail) return;
    setMsg("");
    const r = await resendVerification(pendingEmail);
    if (r.ok) {
      setCode("");
      setMsgKind("success");
      setMsg(r.message);
      setResendIn(60);
    } else {
      setMsgKind("error");
      setMsg(r.message);
      setResendIn(r.retryAfterSeconds ?? 0);
    }
  };

  const backToForm = () => {
    setStep("form");
    setCode("");
    setMsg("");
  };

  return (
    <div className="auth-page">
      <div className="auth-card">

        <aside className="auth-left">

          <div className="brand">
            <div className="brand-icon">
              <i className="ti ti-home-2" />
            </div>

            <span>HomeFix</span>
          </div>

          <div className="auth-hero">
            <h2>Servicios del hogar, sin vueltas.</h2>
            <p>Conecta con quien necesita una mano o con quien sabe cómo darla.</p>
          </div>

          <div className="auth-features">
            <Feature
              icon="ti-briefcase"
              title="Encuentra trabajo"
              text="Postúlate a ofertas de tu oficio."
            />

            <Feature
              icon="ti-speakerphone"
              title="Publica ofertas"
              text="Describe el trabajo y recibe postulaciones."
            />

            <Feature
              icon="ti-shield-check"
              title="Rápido y seguro"
              text="Crea tu cuenta y entra al instante."
            />
          </div>

        </aside>

        <section className="auth-right">

          {step === "verify" ? (

            <form className="verification-panel" onSubmit={submitCode}>

              <div className="verification-icon">
                <i className="ti ti-mail-check" />
              </div>

              <h1>Revisa tu correo</h1>

              <p className="form-sub">
                Enviamos un código de seguridad de 6 dígitos a{" "}
                <strong>{pendingEmail}</strong>. Caduca en 15 minutos.
              </p>

              <div className="field">
                <label>Código de seguridad</label>
                <div className="field-wrap">
                  <i className="ti ti-shield-lock" />
                  <input
                    className="code-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="000000"
                    required
                    autoFocus
                  />
                </div>
              </div>

              {msg && <div className={`msg ${msgKind} form-message-bottom`}>{msg}</div>}

              <button className="btn-main" type="submit" disabled={verifying}>
                {verifying ? "Validando..." : "Validar código y crear cuenta"}
              </button>

              <div className="verification-actions">
                <button
                  type="button"
                  className="btn-link"
                  onClick={resendCode}
                  disabled={resendIn > 0}
                >
                  {resendIn > 0 ? `Reenviar en ${resendIn}s` : "Reenviar código"}
                </button>

                <button type="button" className="btn-link" onClick={backToForm}>
                  Cambiar datos
                </button>
              </div>

            </form>

          ) : (

            <>

          <div className="tabs auth-mode-tabs">

            <button
              type="button"
              className={mode === "login" ? "active" : ""}
              onClick={() => {
                setMode("login");
                setMsg("");
              }}
            >
              Iniciar sesión
            </button>

            <button
              type="button"
              className={mode === "register" ? "active" : ""}
              onClick={() => {
                setMode("register");
                setMsg("");
              }}
            >
              Registrarse
            </button>

          </div>

          {mode === "login" ? (

            <form onSubmit={submit}>

              <h1>Inicia sesión</h1>

              <p className="form-sub">
                Ingresa tus credenciales para acceder a tu cuenta.
              </p>

              <Field
                label="Correo electrónico"
                value={email}
                onChange={setEmail}
                type="email"
                icon="ti-mail"
              />

              <PasswordInput
                label="Contraseña"
                value={password}
                onChange={setPassword}
                visible={showLoginPassword}
                onToggle={() => setShowLoginPassword(v => !v)}
              />

              {msg && <div className="msg error form-message-bottom">{msg}</div>}

              <button
                className="btn-main"
                type="submit"
              >
                Entrar a mi cuenta
              </button>


            </form>

          ) : (

            <form onSubmit={submit}>

              <h1>Crea tu cuenta</h1>

              <p className="form-sub">
                Registra tus datos personales para crear tu perfil de HomeFix.
              </p>

              <h3 className="form-section">Datos personales</h3>

              <div className="field-row">

                <Field
                  label="Nombre"
                  value={form.nombre}
                  onChange={v => set("nombre", v)}
                  icon=""
                />

                <Field
                  label="Apellido"
                  value={form.apellido}
                  onChange={v => set("apellido", v)}
                  icon=""
                />

              </div>

              <div className="field-row">

                <div className="field">

                  <label>Tipo de documento</label>

                  <select
                    value={form.tipoDocumento}
                    onChange={e =>
                      set("tipoDocumento", e.target.value)
                    }
                    required
                  >
                    <option value="">
                      Selecciona un tipo
                    </option>

                    <option value="CC">
                      Cédula de ciudadanía (CC)
                    </option>

                    <option value="CE">
                      Cédula de extranjería (CE)
                    </option>

                    <option value="Pasaporte">
                      Pasaporte
                    </option>

                    <option value="PEP">
                      Permiso especial de permanencia (PEP)
                    </option>

                  </select>

                </div>

                <Field
                  label="Número de documento"
                  value={form.documento}
                  onChange={v => set("documento", v)}
                  icon="ti-id"
                />

              </div>

              <div className="field-row">

                <Field
                  label="Fecha de nacimiento"
                  value={form.fechaNacimiento}
                  onChange={v =>
                    set("fechaNacimiento", v)
                  }
                  type="date"
                  icon="ti-calendar"
                  max={minBirthDate}
                />

                <div className="field">

                  <label>Sexo</label>

                  <select
                    value={form.sexo}
                    onChange={e =>
                      set("sexo", e.target.value)
                    }
                    required
                  >
                    <option value="">
                      Selecciona una opción
                    </option>

                    <option value="Femenino">
                      Femenino
                    </option>

                    <option value="Masculino">
                      Masculino
                    </option>

                  </select>

                </div>

              </div>

              <div className="field-row">

                <Field
                  label="Teléfono"
                  value={form.telefono}
                  onChange={v =>
                    set("telefono", v)
                  }
                  icon="ti-phone"
                />

                <Field
                  label="Correo electrónico"
                  value={form.correo}
                  onChange={v =>
                    set("correo", v)
                  }
                  type="email"
                  icon="ti-mail"
                />

              </div>

              <h3 className="form-section">Dónde vives</h3>

              <div className="field-row">

                <div className="field">

                  <label>Ciudad</label>

                  <select
                    value={form.ciudad}
                    onChange={e => {
                      const ciudad = e.target.value;
                      set("ciudad", ciudad);
                      if (ciudad !== "Bogotá") set("localidad", "");
                    }}
                    required
                  >
                    <option value="">
                      Selecciona una ciudad
                    </option>

                    <option>Bogotá</option>
                    <option>Soacha</option>
                    <option>Chía</option>
                    <option>Cota</option>
                    <option>Funza</option>
                    <option>Mosquera</option>
                    <option>Madrid</option>
                    <option>La Calera</option>
                    <option>Sibaté</option>
                    <option>Cajicá</option>
                    <option>Tabio</option>
                    <option>Zipaquirá</option>
                    <option>Sopó</option>
                    <option>Gachancipá</option>
                    <option>Facatativá</option>
                    <option>Tocancipá</option>

                  </select>

                </div>

                <div className="field">
                  <label>Localidad</label>
                  {form.ciudad === "Bogotá" ? (
                    <select
                      value={form.localidad}
                      onChange={e => set("localidad", e.target.value)}
                      required
                    >
                      <option value="">Seleccione una localidad</option>
                      {BOGOTA_LOCALIDADES.map(localidad => (
                        <option key={localidad}>{localidad}</option>
                      ))}
                    </select>
                  ) : (
                    <div className="readonly-field">Solo se solicita localidad para Bogotá</div>
                  )}
                </div>

              </div>

              <Field
                label="Barrio"
                value={form.barrio}
                onChange={v =>
                  set("barrio", v)
                }
                icon="ti-map-pin"
              />

              <Field
                label="Dirección"
                value={form.direccion}
                onChange={v =>
                  set("direccion", v)
                }
                icon="ti-map-pin"
              />

              <h3 className="form-section">Tu cuenta</h3>

              <div className="field">

                <label>
                  ¿Cómo usarás HomeFix?
                </label>

                <div className="role-row">

                  <RoleCard
                    selected={
                      form.rol === "trabajador"
                    }
                    onClick={() =>
                      set("rol", "trabajador")
                    }
                    icon="ti-tool"
                    title="Trabajador"
                    text="Ofrece tus servicios"
                  />

                  <RoleCard
                    selected={
                      form.rol === "empleador"
                    }
                    onClick={() =>
                      set("rol", "empleador")
                    }
                    icon="ti-home"
                    title="Empleador"
                    text="Busca profesionales"
                  />

                </div>

              </div>

              <PasswordField
                value={form.password}
                onChange={v => set("password", v)}
                visible={showRegisterPassword}
                onToggle={() => setShowRegisterPassword(v => !v)}
              />

              <PasswordInput
                label="Confirmar contraseña"
                value={confirmPassword}
                onChange={setConfirmPassword}
                visible={showConfirmPassword}
                onToggle={() => setShowConfirmPassword(v => !v)}
              />

              {msg && <div className="msg error form-message-bottom">{msg}</div>}

              <button
                className="btn-main"
                type="submit"
              >
                Crear mi cuenta
              </button>

              <p className="terms">
                Al registrarte aceptas los <Link to="/terminos">Términos y condiciones</Link> y la <Link to="/privacidad">Política de privacidad</Link>.
              </p>

            </form>

          )}

            </>
          )}

        </section>

      </div>
      <Footer />
      <CookieBanner />
    </div>
  );
}

function Feature({
  icon,
  title,
  text
}: {
  icon: string;
  title: string;
  text: string;
}) {
  return (
    <div className="feature">
      <div className="feat-icon"><i className={`ti ${icon}`} /></div>
      <div>
        <b>{title}</b>
        <p>{text}</p>
      </div>
    </div>
  );
}

function RoleCard({
  selected,
  onClick,
  icon,
  title,
  text
}: {
  selected: boolean;
  onClick: () => void;
  icon: string;
  title: string;
  text: string;
}) {
  return (
    <button
      type="button"
      className={`role-card ${selected ? "selected" : ""}`}
      onClick={onClick}
      aria-pressed={selected}
    >
      <i className={`ti ${icon}`} />
      <b>{title}</b>
      <span>{text}</span>
    </button>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  icon,
  max,
  maxLength,
  placeholder,
  required = true
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  icon: string;
  max?: string;
  maxLength?: number;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div className="field">

      <label>
        {label}
      </label>

      <div className="field-wrap">

        {icon && <i className={"ti " + icon} />}

        <input
          type={type}
          value={value}
          onChange={e => onChange(e.target.value)}
          required={required}
          max={max}
          maxLength={maxLength ?? (label === "Nombre" || label === "Apellido" ? 50 : label === "Número de documento" ? 15 : label === "Teléfono" ? 15 : undefined)}
          minLength={label === "Nombre" || label === "Apellido" ? 2 : undefined}
          inputMode={label === "Número de documento" || label === "Teléfono" ? "numeric" : type === "email" ? "email" : undefined}
          placeholder={placeholder}
          onPaste={e => { if (type === "password") e.preventDefault(); }}
          onDrop={e => { if (type === "password") e.preventDefault(); }}
          pattern={label === "Nombre" || label === "Apellido" ? "[A-Za-zÁÉÍÓÚÜÑáéíóúüñ' -]{2,50}" : label === "Número de documento" ? "\\d{6,15}" : label === "Teléfono" ? "\\d{7,15}" : undefined}
        />

      </div>

    </div>
  );
}

function PasswordInput({
  label,
  value,
  onChange,
  visible,
  onToggle
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  visible: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="field password-field">
      <label>{label}</label>
      <div className="field-wrap password-input-wrap">
        <i className="ti ti-lock" />
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={e => onChange(e.target.value)}
          onPaste={e => e.preventDefault()}
          onDrop={e => e.preventDefault()}
          required
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
        />
        <button type="button" className="password-toggle" onClick={onToggle} aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} title={visible ? "Ocultar contraseña" : "Mostrar contraseña"}>
          <i className={`ti ${visible ? "ti-eye-off" : "ti-eye"}`} />
        </button>
      </div>
    </div>
  );
}

function PasswordField({ value, onChange, visible, onToggle }: { value: string; onChange: (v: string) => void; visible: boolean; onToggle: () => void; }) {
  const checks = {
    length: value.length >= 8,
    lower: /[a-z]/.test(value),
    upper: /[A-Z]/.test(value),
    number: /\d/.test(value),
    special: /[^A-Za-z0-9]/.test(value)
  };
  const score = Object.values(checks).filter(Boolean).length;
  const label = value.length === 0 ? "Escribe una contraseña" : score <= 2 ? "Contraseña débil" : score <= 4 ? "Contraseña media" : "Contraseña segura";

  return (
    <div className="field password-field">
      <label>Contraseña</label>
      <div className="field-wrap password-input-wrap">
        <i className="ti ti-lock" />
        <input
          type={visible ? "text" : "password"}
          value={value}
          onChange={e => onChange(e.target.value)}
          onPaste={e => e.preventDefault()}
          onDrop={e => e.preventDefault()}
          required
          autoComplete="new-password"
          placeholder="Mínimo 8 caracteres"
        />
        <button type="button" className="password-toggle" onClick={onToggle} aria-label={visible ? "Ocultar contraseña" : "Mostrar contraseña"} title={visible ? "Ocultar contraseña" : "Mostrar contraseña"}>
          <i className={`ti ${visible ? "ti-eye-off" : "ti-eye"}`} />
        </button>
      </div>
      <div className="password-strength" aria-live="polite">
        <div className="strength-bars">
          {[0, 1, 2, 3, 4].map(i => <span key={i} className={i < score ? `filled strength-${score}` : ""} />)}
        </div>
        <b className={`strength-label strength-${score}`}>{label}</b>
      </div>
      <div className="password-rules">
        <span className={checks.length ? "valid" : ""}><i className={checks.length ? "ti ti-check" : "ti ti-circle"} />8+ caracteres</span>
        <span className={checks.upper && checks.lower ? "valid" : ""}><i className={checks.upper && checks.lower ? "ti ti-check" : "ti ti-circle"} />Mayúscula y minúscula</span>
        <span className={checks.number ? "valid" : ""}><i className={checks.number ? "ti ti-check" : "ti ti-circle"} />Un número</span>
        <span className={checks.special ? "valid" : ""}><i className={checks.special ? "ti ti-check" : "ti ti-circle"} />Un carácter especial</span>
      </div>
    </div>
  );
}
