/**
 * Browser fetch wrapper for the Spring API.
 */
import { clearToken, getToken } from "@/features/auth/session";

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(
  /\/$/,
  ""
);

export function withQuery(
  path: string,
  params?: Record<string, string | number | boolean | undefined | null>
): string {
  if (!params) {
    return path;
  }
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") {
      continue;
    }
    search.set(key, String(value));
  }
  const query = search.toString();
  return query ? `${path}?${query}` : path;
}

export type ApiErrorBody = {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  path?: string;
};

export class ApiError extends Error {
  readonly status: number;
  readonly body: ApiErrorBody;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message ?? `Request failed (${status})`);
    this.name = "ApiError";
    this.status = status;
    this.body = body;
  }
}

async function parseError(response: Response): Promise<ApiErrorBody> {
  try {
    return (await response.json()) as ApiErrorBody;
  } catch {
    return { status: response.status, message: response.statusText };
  }
}

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const token = getToken();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
  });

  const isLoginCall = path === "/auth/login";
  if (response.status === 401 && !isLoginCall) {
    clearToken();
    window.location.assign("/login");
    throw new ApiError(401, { message: "Authentication required" });
  }

  if (!response.ok) {
    throw new ApiError(response.status, await parseError(response));
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

// A backend message is "user-ready" if it is already written in Spanish for a
// person (e.g. "legalName no puede quedar vacío"). Technical English ones
// ("One or more deliverableIds do not exist", "field: must not be blank")
// must never reach the screen.
function isUserReadySpanish(message: string): boolean {
  return /[áéíóúñ¿¡]|\b(no puede|debe|inválid[oa]|obligatori[oa])\b/i.test(message);
}

/**
 * Turns any error thrown by api() into text that is safe to show a user.
 * - 404            -> fixed message
 * - 409            -> backend message as-is (specific and useful to the user)
 * - 400            -> backend message only if already user-ready Spanish,
 *                     otherwise a generic "check your data"
 * - 401 (login)    -> invalid credentials (any other 401 redirects to /login)
 * - 403 / 5xx      -> fixed messages
 * - network failure (fetch TypeError) -> "could not reach the server"
 * - anything else  -> the caller's contextual fallback
 */
export function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) {
    const backendMessage = error.body.message?.trim();
    switch (error.status) {
      case 400:
        return backendMessage && isUserReadySpanish(backendMessage)
          ? backendMessage
          : "Revisa los datos ingresados.";
      case 401:
        return "Correo o contraseña incorrectos.";
      case 403:
        return "No tienes permiso para realizar esta acción.";
      case 404:
        return "No se encontró el registro.";
      case 409:
        return backendMessage || fallback;
      default:
        return error.status >= 500
          ? "Ocurrió un error en el servidor. Inténtalo de nuevo más tarde."
          : fallback;
    }
  }
  if (error instanceof TypeError) {
    return "No se pudo conectar con el servidor. Revisa tu conexión.";
  }
  return fallback;
}
