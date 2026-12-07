-- Tabla auxiliar para el flujo de registro con verificación por correo.
-- El backend también la crea automáticamente al arrancar (startup event).
-- Puedes ejecutar este script manualmente en PostgreSQL si lo prefieres.

CREATE TABLE IF NOT EXISTS verificacion_pendiente (
    id              BIGSERIAL PRIMARY KEY,
    email           VARCHAR(150) NOT NULL UNIQUE,
    token_hash      VARCHAR(255) NOT NULL,
    payload_json    TEXT NOT NULL,
    expires_at      TIMESTAMPTZ NOT NULL,
    attempts        INTEGER NOT NULL DEFAULT 0,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_verificacion_pendiente_email
    ON verificacion_pendiente (email);
