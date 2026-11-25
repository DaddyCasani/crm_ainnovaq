import type { DeliverableType } from "@/lib/types";

// Same limits as the database columns (file_name VARCHAR(255), file_url VARCHAR(500)).
// Without them an oversized value would reach the DB and come back as a 500.
export const FILE_NAME_MAX = 255;
export const FILE_URL_MAX = 500;

export type DeliverableFormValues = {
  type: DeliverableType;
  fileName: string;
  fileUrl: string;
};

export type DeliverableFormErrors = {
  fileName?: string;
  fileUrl?: string;
};

// Only web links: the value ends up as a clickable link for the team and the client.
export function isHttpUrl(value: string): boolean {
  if (value.startsWith("/")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * The ONE validation of the "add deliverable" form. A file chosen with the Google Picker and a
 * link typed by hand go through exactly this function, so both are checked the same way.
 */
export function validateDeliverableForm(values: DeliverableFormValues): DeliverableFormErrors {
  const errors: DeliverableFormErrors = {};
  const fileName = values.fileName.trim();
  const fileUrl = values.fileUrl.trim();

  if (fileName === "") {
    errors.fileName = "Escribe el nombre del archivo.";
  } else if (fileName.length > FILE_NAME_MAX) {
    errors.fileName = `El nombre no puede pasar de ${FILE_NAME_MAX} caracteres.`;
  }

  if (fileUrl === "") {
    errors.fileUrl = "Pega el link del archivo o elígelo de Google Drive.";
  } else if (!isHttpUrl(fileUrl)) {
    errors.fileUrl = "El link no es válido. Debe empezar con https:// o ser una ruta de subida.";
  } else if (fileUrl.length > FILE_URL_MAX) {
    errors.fileUrl = `El link no puede pasar de ${FILE_URL_MAX} caracteres.`;
  }

  return errors;
}

export function hasErrors(errors: DeliverableFormErrors): boolean {
  return Object.keys(errors).length > 0;
}
