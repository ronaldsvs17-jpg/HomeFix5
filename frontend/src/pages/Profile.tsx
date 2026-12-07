import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Layout from "../components/Layout";
import { useAuth } from "../context/AuthContext";
import type { User } from "../types/User";

type CvItem = { id: string; title: string; detail: string; year?: string };

function loadCv(userId: string, key: string): CvItem[] {
  try {
    return JSON.parse(localStorage.getItem(`homefix_cv_${key}_${userId}`) || "[]");
  } catch {
    return [];
  }
}

function saveCv(userId: string, key: string, items: CvItem[]) {
  localStorage.setItem(`homefix_cv_${key}_${userId}`, JSON.stringify(items));
}

function loadRatingAvg(userId: string): { avg: number; count: number } {
  try {
    const raw = JSON.parse(localStorage.getItem(`homefix_ratings_${userId}`) || "[]") as number[];
    if (!raw.length) return { avg: 0, count: 0 };
    const avg = raw.reduce((a, b) => a + b, 0) / raw.length;
    return { avg: Math.round(avg * 10) / 10, count: raw.length };
  } catch {
    return { avg: 0, count: 0 };
  }
}

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [edit, setEdit] = useState(false);
  const [form, setForm] = useState<User | null>(user);
  const [exp, setExp] = useState<CvItem[]>(() => (user ? loadCv(user.id, "exp") : []));
  const [edu, setEdu] = useState<CvItem[]>(() => (user ? loadCv(user.id, "edu") : []));
  const [certs, setCerts] = useState<CvItem[]>(() => (user ? loadCv(user.id, "cert") : []));
  const [cvEdit, setCvEdit] = useState(false);
  const [draft, setDraft] = useState({ title: "", detail: "", year: "", kind: "exp" as "exp" | "edu" | "cert" });

  const rating = useMemo(() => (user ? loadRatingAvg(user.id) : { avg: 0, count: 0 }), [user]);

  if (!user || !form) return null;

  const set = (key: keyof User, value: string) =>
    setForm(current => (current ? { ...current, [key]: value } : current));

  const save = async () => {
    if (form.nombre.trim().length < 2 || form.apellido.trim().length < 2) {
      alert("Escribe un nombre y apellido válidos.");
      return;
    }
    if (!form.ciudad.trim()) {
      alert("Selecciona tu ciudad.");
      return;
    }
    if (user.rol === "trabajador" && !form.especialidad?.trim()) {
      alert("Agrega tu oficio o especialidad.");
      return;
    }
    await updateUser(form);
    setEdit(false);
  };

  const addCv = () => {
    if (!draft.title.trim()) return;
    const item: CvItem = {
      id: crypto.randomUUID(),
      title: draft.title.trim(),
      detail: draft.detail.trim(),
      year: draft.year.trim() || undefined,
    };
    if (draft.kind === "exp") {
      const next = [...exp, item];
      setExp(next);
      saveCv(user.id, "exp", next);
    } else if (draft.kind === "edu") {
      const next = [...edu, item];
      setEdu(next);
      saveCv(user.id, "edu", next);
    } else {
      const next = [...certs, item];
      setCerts(next);
      saveCv(user.id, "cert", next);
    }
    setDraft({ title: "", detail: "", year: "", kind: draft.kind });
  };

  const removeCv = (kind: "exp" | "edu" | "cert", id: string) => {
    if (kind === "exp") {
      const next = exp.filter(i => i.id !== id);
      setExp(next);
      saveCv(user.id, "exp", next);
    } else if (kind === "edu") {
      const next = edu.filter(i => i.id !== id);
      setEdu(next);
      saveCv(user.id, "edu", next);
    } else {
      const next = certs.filter(i => i.id !== id);
      setCerts(next);
      saveCv(user.id, "cert", next);
    }
  };

  const initials = `${user.nombre[0] || ""}${user.apellido[0] || ""}`.toUpperCase();

  const CvList = ({ items, kind, label }: { items: CvItem[]; kind: "exp" | "edu" | "cert"; label: string }) => (
    <div className="public-detail public-description">
      <span>{label}</span>
      {items.length === 0 ? (
        <p>Sin registros aún.</p>
      ) : (
        <ul className="notes-list">
          {items.map(i => (
            <li key={i.id}>
              <strong>{i.title}</strong>
              {i.year ? ` · ${i.year}` : ""}
              {i.detail ? <div style={{ fontSize: 12, marginTop: 2 }}>{i.detail}</div> : null}
              {cvEdit && (
                <button type="button" className="btn btn-outline btn-sm" style={{ marginTop: 6 }} onClick={() => removeCv(kind, i.id)}>
                  Quitar
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <Layout>
      <div className="page-header profile-page-header">
        <div>
          <div className="breadcrumb">
            <Link to="/inicio">Inicio</Link>
            <i className="ti ti-chevron-right" />
            <span>Perfil</span>
          </div>
          <h1>Mi perfil público</h1>
          <p className="section-sub">Información visible al revisar postulados y contrataciones.</p>
        </div>
        <div className="page-actions">
          {edit && (
            <button className="btn btn-outline" onClick={() => { setForm(user); setEdit(false); }}>
              Cancelar
            </button>
          )}
          <button className="btn btn-primary" onClick={() => (edit ? save() : setEdit(true))}>
            <i className={`ti ${edit ? "ti-check" : "ti-pencil"}`} /> {edit ? "Guardar cambios" : "Editar perfil"}
          </button>
        </div>
      </div>

      <section className="public-profile-card">
        <div className="public-profile-banner">
          <span className="public-profile-mark">
            <i className="ti ti-home-heart" />
          </span>
        </div>
        <div className="public-profile-main">
          <div className="public-avatar">{initials}</div>
          <div className="public-identity">
            <h2>
              {user.nombre} {user.apellido}
            </h2>
            <span className={`public-role ${user.rol}`}>
              <i className={`ti ${user.rol === "trabajador" ? "ti-tool" : "ti-building-store"}`} />{" "}
              {user.rol === "trabajador" ? "Trabajador" : "Empleador"}
            </span>
            {rating.count > 0 && (
              <span className="rating-avg" title={`${rating.count} calificaciones`}>
                <i className="ti ti-star-filled" /> {rating.avg} <small>({rating.count})</small>
              </span>
            )}
          </div>
          <div className="public-location">
            <i className="ti ti-map-pin" /> {form.ciudad || "Ciudad sin registrar"}
            {form.barrio ? ` · ${form.barrio}` : ""}
          </div>
        </div>

        <div className="public-profile-content">
          <div className="public-section-title">
            <div>
              <h3>Sobre mí</h3>
              <p>Información visible en HomeFix</p>
            </div>
            <i className="ti ti-shield-check" />
          </div>
          {edit ? (
            <div className="public-edit-grid">
              <div className="field">
                <label>Nombre</label>
                <input value={form.nombre} onChange={e => set("nombre", e.target.value)} required />
              </div>
              <div className="field">
                <label>Apellido</label>
                <input value={form.apellido} onChange={e => set("apellido", e.target.value)} required />
              </div>
              <div className="field">
                <label>Ciudad</label>
                <input value={form.ciudad} onChange={e => set("ciudad", e.target.value)} required />
              </div>
              <div className="field">
                <label>Barrio</label>
                <input value={form.barrio} onChange={e => set("barrio", e.target.value)} />
              </div>
              {user.rol === "trabajador" ? (
                <div className="field public-edit-wide">
                  <label>Oficio o especialidad</label>
                  <input
                    value={form.especialidad || ""}
                    onChange={e => set("especialidad", e.target.value)}
                    placeholder="Ej. Plomería, electricidad, limpieza"
                  />
                </div>
              ) : (
                <>
                  <div className="field">
                    <label>Nombre del negocio (opcional)</label>
                    <input
                      value={form.empresa?.nombre || ""}
                      onChange={e =>
                        setForm(f =>
                          f
                            ? {
                                ...f,
                                empresa: {
                                  nombre: e.target.value,
                                  nit: f.empresa?.nit || "",
                                  telefono: f.empresa?.telefono || "",
                                  correo: f.empresa?.correo || "",
                                  descripcion: f.empresa?.descripcion || "",
                                  sector: f.empresa?.sector || "",
                                },
                              }
                            : f
                        )
                      }
                    />
                  </div>
                  <div className="field">
                    <label>Actividad o sector</label>
                    <input
                      value={form.empresa?.sector || ""}
                      onChange={e =>
                        setForm(f =>
                          f
                            ? {
                                ...f,
                                empresa: {
                                  nombre: f.empresa?.nombre || "",
                                  nit: f.empresa?.nit || "",
                                  telefono: f.empresa?.telefono || "",
                                  correo: f.empresa?.correo || "",
                                  descripcion: f.empresa?.descripcion || "",
                                  sector: e.target.value,
                                },
                              }
                            : f
                        )
                      }
                    />
                  </div>
                </>
              )}
              <div className="field public-edit-wide">
                <label>Descripción breve</label>
                <textarea
                  value={form.descripcion || ""}
                  onChange={e => set("descripcion", e.target.value)}
                  maxLength={400}
                  placeholder="Cuéntales un poco sobre tu experiencia o el tipo de trabajo que buscas/ofreces."
                />
              </div>
            </div>
          ) : (
            <div className="public-details-grid">
              {user.rol === "trabajador" ? (
                <div className="public-detail">
                  <span>Oficio o especialidad</span>
                  <strong>{form.especialidad || "Aún no especificado"}</strong>
                </div>
              ) : (
                <>
                  <div className="public-detail">
                    <span>Negocio</span>
                    <strong>{form.empresa?.nombre || "Particular"}</strong>
                  </div>
                  <div className="public-detail">
                    <span>Actividad</span>
                    <strong>{form.empresa?.sector || "Sin especificar"}</strong>
                  </div>
                </>
              )}
              <div className="public-detail public-description">
                <span>Descripción</span>
                <p>
                  {form.descripcion ||
                    (user.rol === "trabajador"
                      ? "Este trabajador todavía no ha agregado una descripción."
                      : "Este empleador todavía no ha agregado una descripción.")}
                </p>
              </div>
            </div>
          )}

          {user.rol === "trabajador" && (
            <>
              <div className="public-section-title" style={{ marginTop: 28 }}>
                <div>
                  <h3>Hoja de vida</h3>
                  <p>Experiencia, estudios y certificados (visibles al revisar postulados)</p>
                </div>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setCvEdit(v => !v)}>
                  {cvEdit ? "Listo" : "Editar HV"}
                </button>
              </div>
              <div className="public-details-grid">
                <CvList items={exp} kind="exp" label="Experiencia laboral" />
                <CvList items={edu} kind="edu" label="Estudios" />
                <CvList items={certs} kind="cert" label="Certificados" />
              </div>
              {cvEdit && (
                <div className="notes-box" style={{ marginTop: 16 }}>
                  <div className="public-edit-grid">
                    <div className="field">
                      <label>Tipo</label>
                      <select
                        value={draft.kind}
                        onChange={e => setDraft(d => ({ ...d, kind: e.target.value as "exp" | "edu" | "cert" }))}
                      >
                        <option value="exp">Experiencia</option>
                        <option value="edu">Estudios</option>
                        <option value="cert">Certificado</option>
                      </select>
                    </div>
                    <div className="field">
                      <label>Año / periodo</label>
                      <input value={draft.year} onChange={e => setDraft(d => ({ ...d, year: e.target.value }))} placeholder="2020-2023" />
                    </div>
                    <div className="field public-edit-wide">
                      <label>Título</label>
                      <input value={draft.title} onChange={e => setDraft(d => ({ ...d, title: e.target.value }))} placeholder="Cargo, título o nombre del certificado" />
                    </div>
                    <div className="field public-edit-wide">
                      <label>Detalle</label>
                      <textarea value={draft.detail} onChange={e => setDraft(d => ({ ...d, detail: e.target.value }))} placeholder="Empresa, institución o descripción breve" />
                    </div>
                  </div>
                  <button type="button" className="btn btn-primary btn-sm" style={{ marginTop: 10 }} onClick={addCv}>
                    Agregar
                  </button>
                </div>
              )}
            </>
          )}
        </div>
        <div className="public-privacy-note">
          <i className="ti ti-lock" />
          <span>Tu documento, fecha de nacimiento, teléfono, correo y dirección exacta son datos privados y no se muestran en este perfil.</span>
        </div>
      </section>
    </Layout>
  );
}
