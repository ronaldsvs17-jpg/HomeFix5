# Despliegue de HomeFix en Railway

Railway ejecuta **dos servicios** (backend y frontend) y una **base PostgreSQL**.
El repositorio es un monorepo, así que cada servicio debe apuntar a su carpeta.

```
HomeFix/
├── backend/    -> servicio backend  (Dockerfile + railway.toml)
├── frontend/   -> servicio frontend (Dockerfile + railway.toml)
└── ...
```

> El archivo `render.yaml` es de una etapa anterior (Render) y no se usa en
> Railway. Puedes ignorarlo o borrarlo si ya no lo necesitas.

---

## 1. Subir el código a GitHub

Railway despliega desde un repositorio Git. Si el proyecto aún no es un repo:

```bash
cd "D:\HomeFix (5)\HomeFix"
git init
git add .
git commit -m "HomeFix con verificacion por codigo y config Railway"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/homefix.git
git push -u origin main
```

---

## 2. Crear el proyecto y la base de datos

1. Entra a [railway.com](https://railway.com) → **New Project**.
2. **Add a Service** → **Database** → **PostgreSQL**.
3. Railway crea la variable `DATABASE_URL` del servicio de Postgres. El backend
   la reutilizará como referencia.

> El backend crea automáticamente las tablas que falten al arrancar
> (`AUTO_CREATE_TABLES=true`). No necesitas ejecutar un `.sql` manualmente en una
> base nueva. Si ya tienes datos, `create_all` no borra ni modifica nada.

---

## 3. Servicio Backend

1. **Add a Service** → **GitHub Repo** → selecciona el repo.
2. En **Settings**:
   - **Root Directory**: `backend`
   - Railway detecta `backend/railway.toml` y `backend/Dockerfile`.
3. En **Variables**, agrega:

| Variable | Valor |
|---|---|
| `DATABASE_URL` | `${{Postgres.DATABASE_URL}}` (referencia al servicio Postgres) |
| `JWT_SECRET_KEY` | Un secreto largo, p. ej. genera uno con `openssl rand -hex 32` |
| `BACKEND_CORS_ORIGINS` | `["https://TU-FRONTEND.up.railway.app"]` |
| `FRONTEND_URL` | `https://TU-FRONTEND.up.railway.app` |
| `EMAIL_PROVIDER` | `auto` (o `sendgrid`) |
| `SENDGRID_API_KEY` | Tu API Key `SG....` |
| `EMAIL_FROM` | Correo verificado en SendGrid |
| `EMAIL_FROM_NAME` | `HomeFix` |
| `AUTO_CREATE_TABLES` | `true` |
| `VERIFICATION_TOKEN_EXPIRE_MINUTES` | `15` |

4. En **Settings → Networking**, pulsa **Generate Domain**.
5. Despliega. La verificación de salud usa `GET /health/db`.

### Importante: correo en Railway

Railway **bloquea el SMTP saliente** en los planes Free/Trial/Hobby. Por eso el
backend envía los códigos por **HTTPS**:

- **SendGrid API** (`SENDGRID_API_KEY`) — recomendado.
- **Resend API** (`RESEND_API_KEY`) — alternativa.
- SMTP solo funciona en plan Pro o en local.

El backend elige automáticamente el proveedor disponible. En SendGrid:

1. Verifica el remitente en **Settings → Sender Authentication**.
2. Crea una API Key con permiso **Mail Send**.
3. Usa esa clave en `SENDGRID_API_KEY` y el correo verificado en `EMAIL_FROM`.

---

## 4. Servicio Frontend

1. **Add a Service** → **GitHub Repo** → el mismo repo.
2. En **Settings**:
   - **Root Directory**: `frontend`
   - Railway detecta `frontend/railway.toml` y `frontend/Dockerfile`.
3. En **Variables**:

| Variable | Valor |
|---|---|
| `VITE_API_URL` | `https://TU-BACKEND.up.railway.app/api/v1` |

> `VITE_API_URL` se incrusta en el build de Vite. Debe existir **antes** del
> primer deploy; si cambia, hay que **redeploy** del frontend.

4. En **Settings → Networking**, pulsa **Generate Domain**.

---

## 5. Cerrar el círculo (CORS)

Cuando ya tengas las dos URLs públicas:

1. En el **backend**, actualiza:
   - `BACKEND_CORS_ORIGINS` = `["https://TU-FRONTEND.up.railway.app"]`
   - `FRONTEND_URL` = `https://TU-FRONTEND.up.railway.app`
2. En el **frontend**, confirma `VITE_API_URL` con la URL real del backend.
3. Redeploy de los dos servicios si cambió alguna variable.

---

## 6. Probar

- Backend: `https://TU-BACKEND.up.railway.app/health/db` → `{"status":"success",...}`
- Swagger: `https://TU-BACKEND.up.railway.app/docs`
- Frontend: abre `/acceso`, regístrate y revisa el correo. Debe llegar un
  **código de 6 dígitos**; la cuenta se crea al validarlo.

Si el código no llega:

1. Revisa los **Deploy Logs** del backend (ahí queda el error del proveedor).
2. Confirma que `EMAIL_FROM` está verificado en SendGrid.
3. Revisa spam.
4. Si no configuraste correo, el backend imprime el código en los logs
   (`[DEV] Código de verificación...`) y la respuesta lo indica.

---

## 7. Alternativa por CLI

```bash
npm install -g @railway/cli
railway login
railway init
```

Desde cada carpeta:

```bash
cd backend
railway up
```

```bash
cd frontend
railway up
```

La CLI es opcional; el flujo por GitHub es el recomendado para tener deploys
automáticos en cada push.

---

## Checklist rápido

- [ ] Repo en GitHub.
- [ ] Postgres creado en Railway.
- [ ] Backend con Root Directory `backend` y `DATABASE_URL` referenciada.
- [ ] `JWT_SECRET_KEY`, `BACKEND_CORS_ORIGINS`, `FRONTEND_URL` definidos.
- [ ] `SENDGRID_API_KEY` + `EMAIL_FROM` verificados.
- [ ] Frontend con Root Directory `frontend` y `VITE_API_URL` apuntando al backend.
- [ ] Dominios públicos generados.
- [ ] `/health/db` responde OK.
- [ ] Registro con código de 6 dígitos probado.
