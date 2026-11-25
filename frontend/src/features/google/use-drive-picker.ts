"use client";

import { useCallback, useRef, useState } from "react";
import {
  DRIVE_PICKER_MESSAGES,
  DRIVE_SCOPE,
  failureForRenewal,
  failureFromOAuthError,
  failureFromTokenError,
  isCancellation,
  isTokenUsable,
  tokenExpiresAt,
  type CachedToken,
  type DrivePickerFailure,
} from "@/features/google/drive-picker-errors";
import { GoogleScriptsError, loadGoogleScripts } from "@/features/google/load-google-scripts";

// NEXT_PUBLIC_* values are read when `pnpm dev` starts: restart it after editing .env.local.
const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const API_KEY = process.env.NEXT_PUBLIC_GOOGLE_API_KEY;
const APP_ID = process.env.NEXT_PUBLIC_GOOGLE_APP_ID;

export type DriveItem = { id: string; name: string; url: string };
export type DrivePickMode = "file" | "folder";
export type DrivePickerMessage = { tone: "info" | "error"; text: string };

class DrivePickerError extends Error {
  constructor(readonly failure: DrivePickerFailure) {
    super(failure);
    this.name = "DrivePickerError";
  }
}

// The token lives ONLY in memory (module scope): it dies on reload and never touches
// localStorage, so a script injected later cannot read it from storage.
let cachedToken: CachedToken | null = null;

function requestToken(clientId: string): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    const client = google.accounts.oauth2.initTokenClient({
      client_id: clientId,
      scope: DRIVE_SCOPE,
      callback: (response) => {
        if (response.error) {
          reject(new DrivePickerError(failureFromOAuthError(response.error)));
          return;
        }
        cachedToken = {
          value: response.access_token,
          expiresAt: tokenExpiresAt(Date.now(), Number(response.expires_in)),
        };
        resolve(response.access_token);
      },
      error_callback: (error) => {
        reject(new DrivePickerError(failureFromTokenError(error.type)));
      },
    });
    client.requestAccessToken();
  });
}

async function getAccessToken(clientId: string): Promise<string> {
  if (cachedToken && isTokenUsable(cachedToken, Date.now())) {
    return cachedToken.value;
  }
  const hadExpiredToken = cachedToken !== null;
  cachedToken = null;
  try {
    return await requestToken(clientId);
  } catch (error) {
    if (error instanceof DrivePickerError) {
      throw new DrivePickerError(failureForRenewal(error.failure, hadExpiredToken));
    }
    throw error;
  }
}

function openPicker(
  token: string,
  apiKey: string,
  appId: string,
  mode: DrivePickMode
): Promise<DriveItem | null> {
  return new Promise<DriveItem | null>((resolve, reject) => {
    const view =
      mode === "folder"
        ? new google.picker.DocsView(google.picker.ViewId.FOLDERS).setSelectFolderEnabled(true)
        : new google.picker.DocsView(google.picker.ViewId.DOCS);

    const width = Math.min(Math.max(window.innerWidth * 0.85, 600), 920);
    const height = Math.min(Math.max(window.innerHeight * 0.82, 450), 620);

    const builder = new google.picker.PickerBuilder()
      .setAppId(appId)
      .setDeveloperKey(apiKey)
      .setOAuthToken(token)
      .setOrigin(window.location.origin)
      .setLocale("es-419")
      .setSize(width, height)
      .enableFeature(google.picker.Feature.SUPPORT_DRIVES)
      .setTitle(mode === "folder" ? "Elige una carpeta de Google Drive" : "Elige un archivo de Google Drive")
      .addView(view);

    let isClosed = false;

    const cleanupAndResolve = (picker: google.picker.Picker, item: DriveItem | null) => {
      if (isClosed) return;
      isClosed = true;
      try {
        picker.dispose();
      } catch {
        // Ignored
      }
      resolve(item);
    };

    const cleanupAndReject = (picker: google.picker.Picker, err: Error) => {
      if (isClosed) return;
      isClosed = true;
      try {
        picker.dispose();
      } catch {
        // Ignored
      }
      reject(err);
    };

    builder.setCallback((data) => {
      const action = data[google.picker.Response.ACTION];
      if (action === google.picker.Action.PICKED) {
        const doc = data[google.picker.Response.DOCUMENTS]?.[0];
        if (!doc) {
          cleanupAndResolve(picker, null);
          return;
        }
        const url = doc[google.picker.Document.URL];
        if (!url) {
          cleanupAndReject(picker, new DrivePickerError("unknown"));
          return;
        }
        cleanupAndResolve(picker, {
          id: doc[google.picker.Document.ID],
          name: doc[google.picker.Document.NAME] ?? "Archivo de Drive",
          url,
        });
      } else if (action === google.picker.Action.CANCEL) {
        cleanupAndResolve(picker, null);
      }
    });

    const picker = builder.build();
    picker.setVisible(true);
  });
}

function failureOf(error: unknown): DrivePickerFailure {
  if (error instanceof DrivePickerError) return error.failure;
  if (error instanceof GoogleScriptsError) return "scripts";
  return "unknown";
}

/**
 * Opens the Google Drive Picker (files or folders) and returns what the user chose.
 * Call `prepare()` when the modal opens (loads Google's scripts early so the later click
 * opens the popup right away, which popup blockers require) and `pick()` from a click.
 * `pick()` never throws: it resolves to the chosen item, or null (cancel / failure), and
 * leaves a Spanish explanation in `message`.
 */
export function useDrivePicker() {
  const [isOpening, setIsOpening] = useState(false);
  const [message, setMessage] = useState<DrivePickerMessage | null>(null);
  const busy = useRef(false);

  const clearMessage = useCallback(() => setMessage(null), []);

  const fail = useCallback((failure: DrivePickerFailure) => {
    setMessage({
      tone: isCancellation(failure) ? "info" : "error",
      text: DRIVE_PICKER_MESSAGES[failure],
    });
  }, []);

  const prepare = useCallback(() => {
    if (!CLIENT_ID || !API_KEY || !APP_ID) return;
    loadGoogleScripts().catch(() => {
      // Ignored on purpose: pick() retries the load and reports the problem to the user.
    });
  }, []);

  const pick = useCallback(
    async (mode: DrivePickMode): Promise<DriveItem | null> => {
      if (busy.current) return null;
      busy.current = true;
      setIsOpening(true);
      setMessage(null);
      try {
        if (!CLIENT_ID || !API_KEY || !APP_ID) {
          fail("not_configured");
          return null;
        }
        await loadGoogleScripts();
        const token = await getAccessToken(CLIENT_ID);
        const item = await openPicker(token, API_KEY, APP_ID, mode);
        if (!item) fail("cancelled");
        return item;
      } catch (error) {
        fail(failureOf(error));
        return null;
      } finally {
        setIsOpening(false);
        setTimeout(() => {
          busy.current = false;
        }, 400);
      }
    },
    [fail]
  );

  return { pick, prepare, isOpening, message, clearMessage };
}
