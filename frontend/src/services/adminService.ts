import { api } from "./api";

const ADMIN_TOKEN_KEY = "homefix_admin_token";

export function getAdminToken() { return localStorage.getItem(ADMIN_TOKEN_KEY); }
export function setAdminToken(token: string) { localStorage.setItem(ADMIN_TOKEN_KEY, token); }
export function clearAdminToken() { localStorage.removeItem(ADMIN_TOKEN_KEY); }

function authHeaders() {
  const t = getAdminToken();
  return t ? { Authorization: Bearer  } : {};
}

async function req<T>(method: "get"|"post"|"patch"|"delete", url: string, body?: any): Promise<T> {
  const r = await api.request<T>({ method, url, data: body, headers: authHeaders() });
  return r.data;
}

export const adminService = {
  login: (email: string, password: string) => req<{access_token:string}>("post", "/admin/login", { email, password }),
  me: () => req<any>("get", "/admin/me"),
  metrics: () => req<any>("get", "/admin/metrics"),
  users: (params: any = {}) => req<any>("get", "/admin/users", undefined).then(() => null) as any,
};
