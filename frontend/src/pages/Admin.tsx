import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { adminService, getAdminToken, setAdminToken, clearAdminToken } from "../services/adminService";
import { apiErrorMessage } from "../services/api";

type Tab = "resumen" | "usuarios" | "ofertas" | "reportes" | "categorias" | "auditoria";

export default function Admin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(!!getAdminToken());
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState("");
  const [tab, setTab] = useState<Tab>("resumen");
  const [metrics, setMetrics] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [usersTotal, setUsersTotal] = useState(0);
  const [q, setQ] = useState("");
  const [ofertas, setOfertas] = useState<any[]>([]);
  const [reportes, setReportes] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [audit, setAudit] = useState<any[]>([]);
  const [newCat, setNewCat] = useState("");

  const load = async (t: Tab = tab) => {
    setLoading(true);
    setMsg("");
    try {
      if (t === "resumen") setMetrics(await adminService.metrics());
      if (t === "usuarios") {
        const r = await adminService.users({ q: q || undefined });
        setUsers(r.items || []);
        setUsersTotal(r.total || 0);
      }
      if (t === "ofertas") { const r = await adminService.ofertas({}); setOfertas(r.items || []); }
      if (t === "reportes") { const r = await adminService.reportes({}); setReportes(r.items || []); }
      if (t === "categorias") setCategorias(await adminService.categorias());
      if (t === "auditoria") { const r = await adminService.audit({}); setAudit(r.items || []); }
    } catch (e: any) {
      setMsg(apiErrorMessage(e, "No se pudo cargar la información."));
      if (e?.response?.status === 401 || e?.response?.status === 403) { clearAdminToken(); setAuthed(false); }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { if (authed) void load("resumen"); }, [authed]);
  useEffect(() => { if (authed) void load(tab); }, [tab]);

  const onLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    setLoading(true);
    try {
      const r = await adminService.login(email.trim(), password);
      setAdminToken(r.access_token);
      setAuthed(true);
      setPassword("");
    } catch (e) {
      setMsg(apiErrorMessage(e, "No se pudo iniciar sesión de administrador."));
    } finally {
      setLoading(false);
    }
  };

  const logout = () => { clearAdminToken(); setAuthed(false); setMetrics(null); };

  const toggleStatus = async (u: any) => {
    const next = u.estado_cuenta_interno === "DESACTIVADO" ? "DISPONIBLE" : "DESACTIVADO";
    if (!confirm(`${next === "DESACTIVADO" ? "Desactivar" : "Activar"} a ${u.nombre} ${u.apellido}?`)) return;
    try { await adminService.setUserStatus(u.id_usuario, next); await load("usuarios"); }
    catch (e) { setMsg(apiErrorMessage(e, "No se pudo actualizar el estado.")); }
  };

  const removeUser = async (u: any) => {
    if (!confirm(`Eliminar la cuenta de ${u.email}? Esta acción no se puede deshacer.`)) return;
    try { await adminService.deleteUser(u.id_usuario); await load("usuarios"); }
    catch (e) { setMsg(apiErrorMessage(e, "No se pudo eliminar el usuario.")); }
  };

  const moderateOferta = async (id: number, estado: string) => {
    try { await adminService.moderateOferta(id, estado); await load("ofertas"); }
    catch (e) { setMsg(apiErrorMessage(e, "No se pudo moderar la oferta.")); }
  };

  const resolveReporte = async (id: number, estado: string) => {
    const resolucion = window.prompt("Resolución (opcional):") || undefined;
    try { await adminService.updateReporte(id, { estado, resolucion }); await load("reportes"); }
    catch (e) { setMsg(apiErrorMessage(e, "No se pudo actualizar el reporte.")); }
  };

  const addCategoria = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCat.trim()) return;
    try { await adminService.createCategoria({ nombre: newCat.trim(), activa: true }); setNewCat(""); await load("categorias"); }
    catch (err) { setMsg(apiErrorMessage(err, "No se pudo crear la categoría.")); }
  };

  const toggleCategoria = async (c: any) => {
    try { await adminService.updateCategoria(c.id_categoria, { activa: !c.activa }); await load("categorias"); }
    catch (e) { setMsg(apiErrorMessage(e, "No se pudo actualizar la categoría.")); }
  };

  if (!authed) {
    return (
      <div className="admin-page">
        <div className="admin-login-card">
          <Link className="logo" to="/acceso"><span className="logo-icon"><i className="ti ti-home-2" /></span><span>HomeFix</span></Link>
          <p className="admin-eyebrow">Acceso restringido</p>
          <h1>Panel de administración</h1>
          <p className="form-sub">Ingresa con una cuenta de administrador. Este acceso no está disponible para registro público.</p>
          <form onSubmit={onLogin}>
            <div className="field"><label>Correo</label><div className="field-wrap"><i className="ti ti-mail" /><input type="email" value={email} onChange={e => setEmail(e.target.value)} required /></div></div>
            <div className="field"><label>Contraseña</label><div className="field-wrap"><i className="ti ti-lock" /><input type="password" value={password} onChange={e => setPassword(e.target.value)} required /></div></div>
            {msg && <div className="msg error">{msg}</div>}
            <button className="btn-main" type="submit" disabled={loading}>{loading ? "Ingresando..." : "Ingresar"}</button>
          </form>
          <p className="terms"><Link to="/acceso">Volver al acceso principal</Link></p>
        </div>
      </div>
    );
  }

  const tabs: [Tab, string, string][] = [
    ["resumen", "ti-chart-bar", "Resumen"],
    ["usuarios", "ti-users", "Usuarios"],
    ["ofertas", "ti-briefcase", "Ofertas"],
    ["reportes", "ti-flag", "Reportes"],
    ["categorias", "ti-category", "Categorías"],
    ["auditoria", "ti-history", "Auditoría"],
  ];

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="logo" to="/admin"><span className="logo-icon"><i className="ti ti-home-2" /></span><span>HomeFix</span></Link>
        <p className="admin-side-label">Administración</p>
        <nav className="admin-nav">
          {tabs.map(([k, icon, label]) => (
            <button key={k} className={`admin-nav-item ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>
              <i className={`ti ${icon}`} />{label}
            </button>
          ))}
        </nav>
        <div className="admin-side-foot">
          <Link to="/acceso" className="btn btn-ghost btn-sm" style={{ width: "100%" }}>Ir a HomeFix</Link>
          <button className="btn btn-outline btn-sm" style={{ width: "100%" }} onClick={logout}>Cerrar sesión</button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-header">
          <div>
            <p className="admin-eyebrow">Panel interno</p>
            <h1 style={{ textTransform: "capitalize" }}>{tab}</h1>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => load(tab)} disabled={loading}>
            <i className="ti ti-refresh" /> {loading ? "Cargando..." : "Actualizar"}
          </button>
        </div>

        {msg && <div className="msg error" style={{ marginBottom: 16 }}>{msg}</div>}

        {tab === "resumen" && metrics && (
          <div className="admin-metrics">
            {[
              ["Usuarios", metrics.total_usuarios],
              ["Empleadores", metrics.total_empleadores],
              ["Empleados", metrics.total_empleados],
              ["Admins", metrics.total_admins],
              ["Desactivados", metrics.usuarios_desactivados],
              ["Ofertas", metrics.total_ofertas],
              ["Postulaciones", metrics.total_postulaciones],
              ["Reportes abiertos", metrics.total_reportes_abiertos],
            ].map(([label, val]) => (
              <div className="admin-metric" key={String(label)}><span>{label as string}</span><strong>{String(val)}</strong></div>
            ))}
          </div>
        )}

        {tab === "usuarios" && (
          <div className="admin-card">
            <div className="admin-card-head">
              <h2>Usuarios ({usersTotal})</h2>
              <div className="admin-search">
                <input placeholder="Buscar por nombre, correo o documento" value={q} onChange={e => setQ(e.target.value)} />
                <button className="btn btn-primary btn-sm" onClick={() => load("usuarios")}>Buscar</button>
              </div>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Nombre</th><th>Correo</th><th>Rol</th><th>Estado</th><th>Acciones</th></tr></thead>
                <tbody>
                  {users.map(u => (
                    <tr key={u.id_usuario}>
                      <td>{u.nombre} {u.apellido}</td>
                      <td>{u.email}</td>
                      <td>{u.rol_usuario}</td>
                      <td><span className={`admin-pill ${u.estado_cuenta_interno === "DESACTIVADO" ? "is-red" : "is-green"}`}>{u.estado_cuenta_interno}</span></td>
                      <td className="admin-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => toggleStatus(u)}>{u.estado_cuenta_interno === "DESACTIVADO" ? "Activar" : "Desactivar"}</button>
                        <button className="btn btn-ghost btn-sm admin-danger" onClick={() => removeUser(u)}>Eliminar</button>
                      </td>
                    </tr>
                  ))}
                  {users.length === 0 && <tr><td colSpan={5} className="admin-empty">No hay usuarios para mostrar.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "ofertas" && (
          <div className="admin-card">
            <div className="admin-card-head"><h2>Ofertas</h2></div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>ID</th><th>Labor</th><th>Estado</th><th>Usuario</th><th>Acciones</th></tr></thead>
                <tbody>
                  {ofertas.map(o => (
                    <tr key={o.id_postulacion_turno}>
                      <td>{o.id_postulacion_turno}</td>
                      <td>{o.tipo_labor}<div className="admin-sub">{o.especificacion_labor}</div></td>
                      <td><span className="admin-pill">{o.estado_postulacion}</span></td>
                      <td>{o.id_usuario}</td>
                      <td className="admin-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => moderateOferta(o.id_postulacion_turno, "ACEPTADA")}>Aprobar</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => moderateOferta(o.id_postulacion_turno, "RECHAZADA")}>Rechazar</button>
                      </td>
                    </tr>
                  ))}
                  {ofertas.length === 0 && <tr><td colSpan={5} className="admin-empty">No hay ofertas para mostrar.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "reportes" && (
          <div className="admin-card">
            <div className="admin-card-head"><h2>Reportes</h2></div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>ID</th><th>Tipo</th><th>Motivo</th><th>Estado</th><th>Acciones</th></tr></thead>
                <tbody>
                  {reportes.map(r => (
                    <tr key={r.id_reporte}>
                      <td>{r.id_reporte}</td>
                      <td>{r.tipo}</td>
                      <td>{r.motivo}<div className="admin-sub">{r.descripcion}</div></td>
                      <td><span className="admin-pill">{r.estado}</span></td>
                      <td className="admin-actions">
                        <button className="btn btn-ghost btn-sm" onClick={() => resolveReporte(r.id_reporte, "EN_REVISION")}>En revisión</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => resolveReporte(r.id_reporte, "RESUELTO")}>Resolver</button>
                        <button className="btn btn-ghost btn-sm" onClick={() => resolveReporte(r.id_reporte, "DESCARTADO")}>Descartar</button>
                      </td>
                    </tr>
                  ))}
                  {reportes.length === 0 && <tr><td colSpan={5} className="admin-empty">No hay reportes para mostrar.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "categorias" && (
          <div className="admin-card">
            <div className="admin-card-head">
              <h2>Categorías</h2>
              <form className="admin-search" onSubmit={addCategoria}>
                <input placeholder="Nueva categoría" value={newCat} onChange={e => setNewCat(e.target.value)} />
                <button className="btn btn-primary btn-sm" type="submit">Agregar</button>
              </form>
            </div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Nombre</th><th>Estado</th><th>Acciones</th></tr></thead>
                <tbody>
                  {categorias.map(c => (
                    <tr key={c.id_categoria}>
                      <td>{c.nombre}</td>
                      <td><span className={`admin-pill ${c.activa ? "is-green" : "is-red"}`}>{c.activa ? "Activa" : "Inactiva"}</span></td>
                      <td className="admin-actions"><button className="btn btn-ghost btn-sm" onClick={() => toggleCategoria(c)}>{c.activa ? "Desactivar" : "Activar"}</button></td>
                    </tr>
                  ))}
                  {categorias.length === 0 && <tr><td colSpan={3} className="admin-empty">No hay categorías.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === "auditoria" && (
          <div className="admin-card">
            <div className="admin-card-head"><h2>Auditoría</h2></div>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead><tr><th>Fecha</th><th>Admin</th><th>Acción</th><th>Entidad</th><th>Detalle</th></tr></thead>
                <tbody>
                  {audit.map((a: any) => (
                    <tr key={a.id_audit}>
                      <td>{a.created_at ? new Date(a.created_at).toLocaleString("es-CO") : ""}</td>
                      <td>{a.admin_email}</td>
                      <td>{a.accion}</td>
                      <td>{a.entidad || ""} {a.entidad_id || ""}</td>
                      <td className="admin-sub">{a.detalle || ""}</td>
                    </tr>
                  ))}
                  {audit.length === 0 && <tr><td colSpan={5} className="admin-empty">Sin registros de auditoría.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
