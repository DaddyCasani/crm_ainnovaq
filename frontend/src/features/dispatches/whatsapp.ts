import { isHttpUrl } from "@/features/deliverables/deliverable-form";

// Pure helpers to share a dispatch by WhatsApp. No browser, no env vars, no React: everything
// arrives as a parameter so it can be unit tested.

const PERU_COUNTRY_CODE = "51";
// A Peruvian mobile number has 9 digits after the country code.
const PERU_SUBSCRIBER_LENGTH = 9;

/**
 * Keeps only the digits of a phone and puts the Peru prefix (51) in front when it is missing.
 * It does NOT decide if the number is usable (see isValidPeruPhone): the stored phone has no
 * format validation yet, so this just does its best with whatever was typed.
 *  "999 111 222" -> "51999111222"   "+51 999-111-222" -> "51999111222"
 *  "0051999111222" -> "51999111222" (international "00" prefix removed)
 */
export function normalizePeruPhone(raw: string | null | undefined): string {
  // No Peruvian number starts with 0, so leading zeros (00 international, 0 trunk) are noise.
  const digits = (raw ?? "").replace(/\D/g, "").replace(/^0+/, "");
  if (digits === "") {
    return "";
  }
  // Already prefixed: starts with 51 and is longer than a bare 9-digit subscriber number.
  if (digits.startsWith(PERU_COUNTRY_CODE) && digits.length > PERU_SUBSCRIBER_LENGTH) {
    return digits;
  }
  return PERU_COUNTRY_CODE + digits;
}

/** 51 + exactly 9 digits. Anything else (landlines, typos) is not shareable to a chat. */
export function isValidPeruPhone(normalized: string): boolean {
  return new RegExp(`^${PERU_COUNTRY_CODE}\\d{${PERU_SUBSCRIBER_LENGTH}}$`).test(normalized);
}

/** {base}/r/{token}: the TRACKING link (records the first access), never the raw Drive URL. */
export function buildTrackingLink(baseUrl: string, trackingToken: string): string {
  return `${baseUrl.trim().replace(/\/+$/, "")}/r/${encodeURIComponent(trackingToken)}`;
}

const LOCAL_HOSTNAMES = new Set(["localhost", "127.0.0.1", "[::1]", "0.0.0.0"]);

export type TrackingBaseProblem = "missing" | "invalid" | "localhost";

/**
 * Is the configured public base URL safe to put in a message to a client?
 *  - "missing":   not configured (we never invent a default such as localhost)
 *  - "invalid":   not an http(s) URL
 *  - "localhost": points to this machine while the CRM is served from a real domain; the
 *                 client's phone would try to open ITS OWN localhost and the link would be dead
 *                 (and the reception confirmation would never be recorded)
 * Returns null when it is fine.
 */
export function trackingBaseUrlProblem(
  baseUrl: string | undefined,
  pageHostname: string
): TrackingBaseProblem | null {
  const value = (baseUrl ?? "").trim();
  if (value === "") {
    return "missing";
  }
  if (!isHttpUrl(value)) {
    return "invalid";
  }
  const baseIsLocal = LOCAL_HOSTNAMES.has(new URL(value).hostname);
  const pageIsLocal = LOCAL_HOSTNAMES.has(pageHostname);
  return baseIsLocal && !pageIsLocal ? "localhost" : null;
}

export type WhatsAppShareStatus = { canShare: true } | { canShare: false; reason: string };

const BASE_PROBLEM_REASON: Record<TrackingBaseProblem, string> = {
  missing: "La URL pública de seguimiento no está configurada. Avisa al administrador.",
  invalid: "La URL pública de seguimiento no es válida. Avisa al administrador.",
  localhost:
    "La URL de seguimiento apunta a localhost y el cliente no podría abrirla. Avisa al administrador.",
};

const NO_FOLDER_REASON =
  "Este despacho no tiene carpeta de Drive, así que no hay enlace de seguimiento para compartir.";

/**
 * Can this (already sent) dispatch be shared by WhatsApp, and if not, why? The message must
 * carry the tracking link /r/{token}, which only exists when the dispatch has a Drive folder
 * (without it GET /r/{token} is a 404), and which only works if the public base URL is right.
 * We never fall back to the raw Drive link: it would lose the "client opened it" confirmation.
 */
export function whatsappShareStatus(params: {
  driveFolderUrl: string | null | undefined;
  baseProblem: TrackingBaseProblem | null;
}): WhatsAppShareStatus {
  if (params.baseProblem) {
    return { canShare: false, reason: BASE_PROBLEM_REASON[params.baseProblem] };
  }
  if (!params.driveFolderUrl || params.driveFolderUrl.trim() === "") {
    return { canShare: false, reason: NO_FOLDER_REASON };
  }
  return { canShare: true };
}

export function buildWhatsAppMessage(params: { serviceCode: string; trackingLink: string }): string {
  return (
    `Hola, te compartimos los documentos de tu servicio ${params.serviceCode}. ` +
    `Puedes revisarlos y descargarlos aquí: ${params.trackingLink}`
  );
}

/**
 * https://wa.me/{number}?text={encoded message}. With a valid number the chat opens directly;
 * without one (or an invalid one) it is https://wa.me/?text=..., so the user picks the contact.
 */
export function buildWhatsAppUrl(params: { phone: string | null | undefined; message: string }): string {
  const normalized = normalizePeruPhone(params.phone);
  const number = isValidPeruPhone(normalized) ? normalized : "";
  return `https://wa.me/${number}?text=${encodeURIComponent(params.message)}`;
}
