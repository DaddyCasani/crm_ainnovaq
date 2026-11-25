export const TOKEN_STORAGE_KEY = "ainnovaq.crm.token";

export type AuthUser = {
  email: string;
  role: string;
};

type JwtPayload = {
  sub?: string;
  role?: string;
  exp?: number;
};

function fromBase64Url(value: string): string {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  return atob(padded + pad);
}

export function getToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return window.localStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setToken(token: string): void {
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
}

export function clearToken(): void {
  if (typeof window === "undefined") {
    return;
  }
  window.localStorage.removeItem(TOKEN_STORAGE_KEY);
}

/** Reads claims only — the backend already verified the signature when it issued the token. */
export function decodeToken(token: string): AuthUser | null {
  try {
    const payloadPart = token.split(".")[1];
    if (!payloadPart) {
      return null;
    }
    const payload = JSON.parse(fromBase64Url(payloadPart)) as JwtPayload;
    if (typeof payload.exp === "number" && payload.exp * 1000 <= Date.now()) {
      return null;
    }
    if (!payload.sub || !payload.role) {
      return null;
    }
    return { email: payload.sub, role: payload.role };
  } catch {
    return null;
  }
}

export function readStoredUser(): AuthUser | null {
  const token = getToken();
  if (!token) {
    return null;
  }
  const user = decodeToken(token);
  if (!user) {
    clearToken();
  }
  return user;
}
