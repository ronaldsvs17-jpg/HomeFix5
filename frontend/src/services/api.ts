/**
 * Instancia central de Axios: conecta el frontend con el backend real
 * (FastAPI). Agrega automaticamente el token JWT guardado en localStorage
 * a cada request.
 */
import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000/api/v1";

export const api = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("homefix_token");
  if (token && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** Extrae un mensaje de error legible de una respuesta de la API. */
export function apiErrorMessage(error: unknown, fallback: string): string {
  const anyErr = error as {
    response?: { data?: { detail?: unknown } };
  };
  const detail = anyErr?.response?.data?.detail;
  if (typeof detail === "string" && detail.trim()) return detail;
  if (Array.isArray(detail) && detail.length > 0) {
    const first = detail[0] as { msg?: unknown };
    if (typeof first?.msg === "string" && first.msg.trim()) return first.msg;
  }
  return fallback;
}
