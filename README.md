# HomeFix

Plataforma de intermediación de servicios del hogar con tres roles:

- **Administrador**
- **Empleador (Contratista)**
- **Empleado (Trabajador)**

## Estructura del proyecto

```
HomeFix/
├── backend/          # FastAPI + SQLAlchemy + PostgreSQL
│   ├── app/
│   ├── database/     # SQL auxiliar (verificacion_pendiente.sql)
│   ├── Dockerfile
│   └── railway.toml
├── frontend/         # React + TypeScript + Vite
│   ├── src/
│   ├── Dockerfile
│   └── railway.toml
├── RAILWAY.md        # Guía de despliegue paso a paso
└── README.md
```

## Autenticación y código de seguridad por correo

El registro se hace en **dos pasos** y la cuenta **no existe** hasta validar el
código:

1. El usuario completa el formulario en el frontend.
2. El frontend envía los datos a `POST /api/v1/auth/request-verification`.
3. El **backend genera un código de 6 dígitos** (`secrets`), guarda su **hash**
   en `verificacion_pendiente` junto con los datos del registro y el **hash de
   la contraseña** (nunca la contraseña en claro), y envía el código por correo.
4. El usuario escribe el código en la pantalla de verificación; el frontend
   llama a `POST /api/v1/auth/verify-and-register` con `{ email, code }`.
5. El backend comprueba hash, expiración e intentos, crea la cuenta y devuelve
   el JWT para iniciar sesión.
6. Reenvío: `POST /api/v1/auth/resend-verification` con `{ "email": "..." }`.

Medidas de seguridad incluidas:

- Código de 6 dígitos con **hash Argon2** y **5 intentos** máximo.
- Expiración configurable (15 minutos por defecto).
- **Cooldown de 60 s** entre envíos al mismo correo.
- El código nunca se muestra en la UI ni se guarda en el navegador.
- El registro público solo permite roles `EMPLEADO` y `CONTRATISTA`.
- Validación de fortaleza de contraseña también en el backend.

La tabla `verificacion_pendiente` se crea al arrancar el backend. Las demás
tablas también se crean si faltan (`AUTO_CREATE_TABLES=true`), sin modificar
las existentes.

### Configurar el envío de correo

Railway **bloquea el SMTP saliente** en planes Free/Trial/Hobby, así que el
backend usa APIs HTTPS por defecto:

| Prioridad | Proveedor | Variables |
|---|---|---|
| 1 | SendGrid API | `SENDGRID_API_KEY`, `EMAIL_FROM` |
| 2 | Resend API | `RESEND_API_KEY`, `EMAIL_FROM` |
| 3 | SMTP (local / Railway Pro) | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD` |

Con `EMAIL_PROVIDER=auto` se elige el primero disponible. Ejemplo para SendGrid:

```env
EMAIL_PROVIDER=sendgrid
SENDGRID_API_KEY=SG.tu_api_key_aqui
EMAIL_FROM=noreply@tudominio.com
EMAIL_FROM_NAME=HomeFix
```

1. Crea una API Key en SendGrid con permiso **Mail Send**.
2. Verifica el remitente en **Settings → Sender Authentication**.
3. Copia `backend/.env.example` a `backend/.env` y completa los valores.

Sin proveedor configurado, el código se imprime en los **logs del servidor**
(modo desarrollo) y la respuesta lo indica; no se inventa un código en pantalla.

## Desarrollo local

### Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env        # ajusta DATABASE_URL, JWT y correo
uvicorn app.main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
cp .env.example .env        # VITE_API_URL=http://localhost:8000/api/v1
npm run dev
```

### Base de datos

Crea una base PostgreSQL y configura `DATABASE_URL`. Al arrancar, el backend
crea las tablas que falten. El esquema auxiliar también está en
`backend/database/verificacion_pendiente.sql`.

## Despliegue en Railway

Consulta **[RAILWAY.md](RAILWAY.md)** para la guía completa. Resumen:

1. Sube el repo a GitHub.
2. Crea un proyecto en Railway y agrega **PostgreSQL**.
3. Servicio **backend** con Root Directory `backend`:
   - `DATABASE_URL=${{Postgres.DATABASE_URL}}`
   - `JWT_SECRET_KEY`, `BACKEND_CORS_ORIGINS`, `FRONTEND_URL`
   - `SENDGRID_API_KEY`, `EMAIL_FROM`
4. Servicio **frontend** con Root Directory `frontend`:
   - `VITE_API_URL=https://TU-BACKEND.up.railway.app/api/v1`
5. Genera dominios públicos y redeploy si cambian variables.

> `VITE_API_URL` se incrusta en el build de Vite: debe existir antes de
> desplegar el frontend.

## Roles y flujo principal

| Rol | Puede |
|---|---|
| Empleado | Ver ofertas, postularse, gestionar hoja de vida |
| Contratista | Publicar turnos/ofertas, ver postulados, gestionar empresa |
| Administrador | Gestión global (según endpoints implementados) |

## API

Documentación interactiva (local):

- Swagger: <http://localhost:8000/docs>
- OpenAPI: <http://localhost:8000/api/v1/openapi.json>

Endpoints de autenticación:

- `POST /api/v1/auth/request-verification` – envía el código de 6 dígitos.
- `POST /api/v1/auth/verify-and-register` – valida el código y crea la cuenta.
- `POST /api/v1/auth/resend-verification` – reenvía un código nuevo.
- `POST /api/v1/auth/login` – inicia sesión.
- `GET  /api/v1/auth/me` – usuario autenticado.

## Estado y pendientes conocidos

- El backend crea el esquema automáticamente, pero no hay migraciones
  (Alembic). Para cambios futuros de columnas conviene añadirlas.
- Los datos de empresa del contratista se guardan parcialmente en
  `localStorage`; no hay endpoint para editar la empresa.
- No hay tests automatizados ni rate limiting por IP (solo por código/correo).
