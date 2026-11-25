// Pure rules of the Drive Picker flow (no browser, no React) so they can be unit tested.

// Minimum privilege: the app only sees the files/folders the user picks in the Picker.
// NOT drive.readonly, which would expose the user's whole Drive (client documents included).
export const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive.file";

export type DrivePickerFailure =
  | "not_configured"
  | "scripts"
  | "popup_blocked"
  | "cancelled"
  | "access_denied"
  | "token_expired"
  | "unknown";

// One user-facing message per failure: Spanish, no raw Google/technical text.
export const DRIVE_PICKER_MESSAGES: Record<DrivePickerFailure, string> = {
  not_configured:
    "Google Drive no está configurado en este entorno. Pega el link a mano.",
  scripts:
    "No se pudo cargar Google Drive. Revisa tu conexión (o desactiva el bloqueador de anuncios) e inténtalo de nuevo, o pega el link a mano.",
  popup_blocked:
    "Tu navegador bloqueó la ventana de Google. Permite las ventanas emergentes para este sitio e inténtalo de nuevo, o pega el link a mano.",
  cancelled: "No se eligió ningún archivo.",
  access_denied:
    "No diste acceso a Google Drive. Puedes intentarlo otra vez o pegar el link a mano.",
  token_expired:
    "Tu sesión de Google venció. Vuelve a pulsar el botón y acepta el acceso.",
  unknown:
    "No se pudo conectar con Google Drive. Inténtalo de nuevo o pega el link a mano.",
};

// "cancelled" is not an error: the user just closed the window. The UI shows it as a neutral note.
export function isCancellation(failure: DrivePickerFailure): boolean {
  return failure === "cancelled";
}

// Types reported by Google Identity Services' error_callback.
export function failureFromTokenError(type: string | undefined): DrivePickerFailure {
  switch (type) {
    case "popup_failed_to_open":
      return "popup_blocked";
    case "popup_closed":
      return "cancelled";
    default:
      return "unknown";
  }
}

// OAuth `error` field of a token response (e.g. the user pressed "Cancel" in the consent screen).
export function failureFromOAuthError(error: string | undefined): DrivePickerFailure {
  return error === "access_denied" ? "access_denied" : "unknown";
}

// If we were renewing a token that had already expired, a generic failure is best explained as
// "your session expired". Real cancellations/denials keep their own message.
export function failureForRenewal(
  failure: DrivePickerFailure,
  hadExpiredToken: boolean
): DrivePickerFailure {
  return hadExpiredToken && failure === "unknown" ? "token_expired" : failure;
}

export type CachedToken = { value: string; expiresAt: number };

// Renew a bit BEFORE the real expiry so the Picker never opens with a token about to die.
export const TOKEN_SAFETY_MARGIN_MS = 60_000;

export function tokenExpiresAt(now: number, expiresInSeconds: number): number {
  return now + expiresInSeconds * 1000;
}

export function isTokenUsable(token: CachedToken | null, now: number): boolean {
  return token !== null && token.expiresAt - now > TOKEN_SAFETY_MARGIN_MS;
}
