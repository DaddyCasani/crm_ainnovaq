// Loads Google's browser libraries ON DEMAND (when a modal that needs the Drive Picker
// opens), never from the global layout:
//  - api.js     (gapi)  -> gives us the Picker module
//  - gsi/client (GIS)   -> gives us the OAuth token client
// The promises are cached so opening the modal many times loads each script once.

const GAPI_SRC = "https://apis.google.com/js/api.js";
const GIS_SRC = "https://accounts.google.com/gsi/client";
const PICKER_MODULE_TIMEOUT_MS = 10_000;

export const GOOGLE_LOAD_ERROR_MESSAGE =
  "No se pudo cargar Google Drive. Revisa tu conexión (o desactiva el bloqueador de anuncios) e inténtalo de nuevo.";

export class GoogleScriptsError extends Error {
  constructor() {
    super(GOOGLE_LOAD_ERROR_MESSAGE);
    this.name = "GoogleScriptsError";
  }
}

const scriptPromises = new Map<string, Promise<void>>();

function loadScript(src: string): Promise<void> {
  const cached = scriptPromises.get(src);
  if (cached) {
    return cached;
  }

  const promise = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new GoogleScriptsError());
    };
    document.head.appendChild(script);
  });

  scriptPromises.set(src, promise);
  // A failed load must not be cached forever: forget it so the next attempt retries.
  promise.catch(() => scriptPromises.delete(src));
  return promise;
}

// api.js only defines `gapi`; the Picker itself is a separate module loaded through gapi.load.
function loadPickerModule(): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    gapi.load("picker", {
      callback: () => resolve(),
      onerror: () => reject(new GoogleScriptsError()),
      timeout: PICKER_MODULE_TIMEOUT_MS,
      ontimeout: () => reject(new GoogleScriptsError()),
    });
  });
}

let ready: Promise<void> | null = null;

export function loadGoogleScripts(): Promise<void> {
  if (!ready) {
    ready = Promise.all([loadScript(GAPI_SRC), loadScript(GIS_SRC)]).then(loadPickerModule);
    ready.catch(() => {
      ready = null;
    });
  }
  return ready;
}
