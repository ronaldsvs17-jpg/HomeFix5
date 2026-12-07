/**
 * AuthContext conectado al backend real (FastAPI + PostgreSQL).
 * Registro en dos pasos: se envía un código de 6 dígitos al correo y la
 * cuenta se crea cuando el usuario lo valida.
 */
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { User } from "../types/User";
import { authService } from "../services/authService";
import { toUsuarioCreatePayload, userFromBackend } from "../services/mappers";
import { apiErrorMessage } from "../services/api";
import { loadProfileExtras, saveProfileExtras, type ProfileExtras } from "../services/profileExtras";

interface RegisterResult {
  ok: boolean;
  message: string;
  retryAfterSeconds?: number;
}

interface AuthContextType {
  user: User | null;
  /** Paso 1: envía el código de seguridad al correo. */
  register: (data: Omit<User, "id">) => Promise<RegisterResult>;
  /** Paso 2: valida el código, crea la cuenta e inicia sesión. */
  verifyRegistration: (email: string, code: string, data: Omit<User, "id">) => Promise<RegisterResult>;
  /** Reenvía un código nuevo al correo pendiente. */
  resendVerification: (email: string) => Promise<RegisterResult>;
  login: (correo: string, password: string) => Promise<{ ok: boolean; message: string }>;
  logout: () => void;
  updateUser: (data: Partial<User>) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const CURRENT_KEY = "homefix_current_user";

function extrasFromData(data: Partial<User>): ProfileExtras {
  return {
    ciudad: data.ciudad,
    localidad: data.localidad,
    barrio: data.barrio,
    direccion: data.direccion,
    especialidad: data.especialidad,
    experiencia: data.experiencia,
    servicio: data.servicio,
    descripcion: data.descripcion,
    skills: data.skills,
    hojaVida: data.hojaVida,
    estudios: data.estudios,
    empresa: data.empresa,
  };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      return JSON.parse(localStorage.getItem(CURRENT_KEY) || "null");
    } catch {
      return null;
    }
  });

  useEffect(() => {
    if (user) localStorage.setItem(CURRENT_KEY, JSON.stringify(user));
    else localStorage.removeItem(CURRENT_KEY);
  }, [user]);

  useEffect(() => {
    const token = localStorage.getItem("homefix_token");
    if (!token) return;
    authService
      .me()
      .then((backendUser) => {
        const extras = loadProfileExtras(String(backendUser.id_usuario));
        setUser(userFromBackend(backendUser, extras));
      })
      .catch(() => {
        localStorage.removeItem("homefix_token");
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Paso 1: solicita el código de seguridad por correo (aún no crea la cuenta). */
  const register = async (data: Omit<User, "id">): Promise<RegisterResult> => {
    try {
      const payload = toUsuarioCreatePayload(data);
      const res = await authService.requestVerification(payload);
      return {
        ok: res.ok,
        message: res.message,
        retryAfterSeconds: res.retry_after_seconds ?? undefined,
      };
    } catch (error) {
      return {
        ok: false,
        message: apiErrorMessage(error, "No se pudo enviar el código de verificación. Intenta de nuevo."),
      };
    }
  };

  /** Paso 2: valida el código, crea la cuenta e inicia sesión. */
  const verifyRegistration = async (
    email: string,
    code: string,
    data: Omit<User, "id">
  ): Promise<RegisterResult> => {
    try {
      const res = await authService.verifyAndRegister(email, code);
      if (!res.ok || !res.access_token || !res.usuario) {
        return { ok: false, message: res.message || "No se pudo validar el código." };
      }

      localStorage.setItem("homefix_token", res.access_token);
      const extras = extrasFromData(data);
      saveProfileExtras(String(res.usuario.id_usuario), extras);
      setUser(userFromBackend(res.usuario, extras));

      return { ok: true, message: res.message || "Cuenta creada. Bienvenido a HomeFix." };
    } catch (error) {
      return {
        ok: false,
        message: apiErrorMessage(error, "No se pudo validar el código. Intenta de nuevo."),
      };
    }
  };

  const resendVerification = async (email: string): Promise<RegisterResult> => {
    try {
      const res = await authService.resendVerification(email);
      return {
        ok: res.ok,
        message: res.message,
        retryAfterSeconds: res.retry_after_seconds ?? undefined,
      };
    } catch (error) {
      return {
        ok: false,
        message: apiErrorMessage(error, "No se pudo reenviar el código. Intenta de nuevo."),
      };
    }
  };

  const login = async (correo: string, password: string) => {
    try {
      const { access_token } = await authService.login(correo, password);
      localStorage.setItem("homefix_token", access_token);

      const backendUser = await authService.me();
      const extras = loadProfileExtras(String(backendUser.id_usuario));
      setUser(userFromBackend(backendUser, extras));

      return { ok: true, message: "Inicio de sesión correcto." };
    } catch (error) {
      localStorage.removeItem("homefix_token");
      return { ok: false, message: apiErrorMessage(error, "Correo o contraseña incorrectos.") };
    }
  };

  const logout = () => {
    localStorage.removeItem("homefix_token");
    setUser(null);
  };

  const updateUser = async (data: Partial<User>) => {
    if (!user) return;
    const safeData = { ...data, documento: user.documento };

    try {
      const backendUser = await authService.updateUsuario(user.id, {
        nombre: safeData.nombre,
        apellido: safeData.apellido,
        telefono: safeData.telefono,
      });
      const extras: ProfileExtras = extrasFromData(safeData);
      saveProfileExtras(user.id, extras);
      setUser(userFromBackend(backendUser, { ...loadProfileExtras(user.id), ...extras }));
    } catch {
      const extras: ProfileExtras = extrasFromData(safeData);
      saveProfileExtras(user.id, extras);
      setUser({ ...user, ...safeData } as User);
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, register, verifyRegistration, resendVerification, login, logout, updateUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth debe usarse dentro de AuthProvider");
  return ctx;
};
