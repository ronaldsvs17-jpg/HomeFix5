export type CookieConsent = {
  version: 1;
  necessary: true;
  analytics: boolean;
  updatedAt: string;
};

const STORAGE_KEY = "homefix_cookie_consent_v1";
export const COOKIE_CONSENT_EVENT = "homefix:cookie-consent-changed";
export const OPEN_COOKIE_SETTINGS_EVENT = "homefix:open-cookie-settings";

const DEFAULT_CONSENT: CookieConsent = {
  version: 1,
  necessary: true,
  analytics: false,
  updatedAt: "",
};

function isConsent(value: unknown): value is CookieConsent {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<CookieConsent>;
  return v.version === 1 && v.necessary === true && typeof v.analytics === "boolean" && typeof v.updatedAt === "string";
}

export function getCookieConsent(): CookieConsent | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isConsent(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function hasCookieConsent(): boolean {
  return getCookieConsent() !== null;
}

export function saveCookieConsent(analytics: boolean): CookieConsent {
  const consent: CookieConsent = {
    ...DEFAULT_CONSENT,
    analytics,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(STORAGE_KEY, JSON.stringify(consent));
  window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: consent }));
  return consent;
}

export function openCookieSettings(): void {
  window.dispatchEvent(new Event(OPEN_COOKIE_SETTINGS_EVENT));
}
