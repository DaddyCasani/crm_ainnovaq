import { isHttpUrl } from "@/features/deliverables/deliverable-form";

// Same limit as the database column (drive_folder_url VARCHAR(500)).
export const DRIVE_FOLDER_URL_MAX = 500;

/**
 * The Drive folder link of a dispatch. It is OPTIONAL: empty is valid (the email then goes out
 * without the tracking link). When present it must be a web link, because GET /r/{token}
 * redirects the client to exactly this value. Returns the error message, or undefined if valid.
 * A folder chosen with the Picker and one pasted by hand are checked by this same function.
 */
export function validateDriveFolderUrl(value: string): string | undefined {
  const url = value.trim();
  if (url === "") {
    return undefined;
  }
  if (!isHttpUrl(url)) {
    return "El link no es válido. Debe empezar con https://";
  }
  if (url.length > DRIVE_FOLDER_URL_MAX) {
    return `El link no puede pasar de ${DRIVE_FOLDER_URL_MAX} caracteres.`;
  }
  return undefined;
}
