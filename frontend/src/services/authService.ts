/** Llamadas al backend para autenticacion y edicion del propio perfil. */
import { api } from "./api";
import type { UsuarioCreatePayload, UsuarioResponsePayload } from "./mappers";

export interface TokenResponsePayload {
  access_token: string;
  token_type: string;
}

export interface RequestVerificationResponsePayload {
  ok: boolean;
  message: string;
  expires_in_minutes?: number | null;
  retry_after_seconds?: number | null;
}

export interface VerifyAndRegisterResponsePayload {
  ok: boolean;
  message: string;
  access_token?: string | null;
  usuario?: UsuarioResponsePayload | null;
}

export const authService = {
  /** Envía un código de seguridad de 6 dígitos al correo. */
  async requestVerification(
    payload: UsuarioCreatePayload
  ): Promise<RequestVerificationResponsePayload> {
    const { data } = await api.post<RequestVerificationResponsePayload>(
      "/auth/request-verification",
      payload
    );
    return data;
  },

  /** Valida el código y crea la cuenta (devuelve JWT si todo va bien). */
  async verifyAndRegister(
    email: string,
    code: string
  ): Promise<VerifyAndRegisterResponsePayload> {
    const { data } = await api.post<VerifyAndRegisterResponsePayload>(
      "/auth/verify-and-register",
      { email, code }
    );
    return data;
  },

  /** Reenvía un código nuevo para un registro pendiente. */
  async resendVerification(email: string): Promise<RequestVerificationResponsePayload> {
    const { data } = await api.post<RequestVerificationResponsePayload>(
      "/auth/resend-verification",
      { email }
    );
    return data;
  },

  async login(email: string, password: string): Promise<TokenResponsePayload> {
    const { data } = await api.post<TokenResponsePayload>("/auth/login", { email, password });
    return data;
  },

  async me(): Promise<UsuarioResponsePayload> {
    const { data } = await api.get<UsuarioResponsePayload>("/auth/me");
    return data;
  },

  async updateUsuario(
    idUsuario: string,
    patch: { nombre?: string; apellido?: string; telefono?: string }
  ): Promise<UsuarioResponsePayload> {
    const { data } = await api.patch<UsuarioResponsePayload>(`/usuarios/${idUsuario}`, patch);
    return data;
  },
};
