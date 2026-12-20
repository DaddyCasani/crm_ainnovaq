import crypto from "crypto";
import fs from "fs";
import path from "path";

export interface DriveApiItem {
  id: string;
  name: string;
  mimeType: string;
  isFolder: boolean;
  webViewLink: string;
  modifiedTime?: string;
  size?: string;
}

export interface DriveFolderResponse {
  currentFolder: {
    id: string;
    name: string;
  };
  breadcrumbs: Array<{ id: string; name: string }>;
  items: DriveApiItem[];
}

interface ServiceAccountCredentials {
  client_email: string;
  private_key: string;
  project_id: string;
}

let cachedToken: { token: string; expiresAt: number } | null = null;

function normalizeServiceAccountCredentials(
  creds: ServiceAccountCredentials
): ServiceAccountCredentials {
  if (typeof creds.private_key === "string" && creds.private_key.includes("\\n")) {
    return {
      ...creds,
      private_key: creds.private_key.replace(/\\n/g, "\n"),
    };
  }
  return creds;
}

async function getRuntimeEnvVar(name: string): Promise<string | undefined> {
  const fromProcess = process.env[name]?.trim();
  if (fromProcess) return fromProcess;
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const ctx = await getCloudflareContext({ async: true });
    const raw = (ctx?.env as Record<string, unknown> | undefined)?.[name];
    if (typeof raw === "string" && raw.trim().length > 0) {
      return raw.trim();
    }
  } catch {
    // Fuera de Cloudflare Workers (next dev / vitest) cae a process.env o archivo local
  }
  return undefined;
}

async function loadCredentials(): Promise<ServiceAccountCredentials> {
  let parseFailureReason: string | null = null;
  let cfKeys: string[] = [];
  try {
    const { getCloudflareContext } = await import("@opennextjs/cloudflare");
    const ctx = await getCloudflareContext({ async: true });
    cfKeys = Object.keys((ctx?.env as Record<string, unknown>) || {});
  } catch {
    // ignore outside Cloudflare
  }

  const inlineJson = await getRuntimeEnvVar("GOOGLE_SERVICE_ACCOUNT_JSON");
  if (inlineJson) {
    try {
      return normalizeServiceAccountCredentials(
        JSON.parse(inlineJson) as ServiceAccountCredentials
      );
    } catch (err: any) {
      parseFailureReason = err?.message || "JSON inválido";
      console.error("Error parsing GOOGLE_SERVICE_ACCOUNT_JSON:", err);
    }
  }

  const base64Json = await getRuntimeEnvVar("GOOGLE_SERVICE_ACCOUNT_JSON_BASE64");
  if (base64Json) {
    try {
      const decoded = Buffer.from(base64Json, "base64").toString("utf-8");
      return normalizeServiceAccountCredentials(
        JSON.parse(decoded) as ServiceAccountCredentials
      );
    } catch (err) {
      console.error("Error parsing GOOGLE_SERVICE_ACCOUNT_JSON_BASE64:", err);
    }
  }

  const keyPathEnv = await getRuntimeEnvVar("GOOGLE_SERVICE_ACCOUNT_KEY_PATH");
  const possiblePaths = [
    keyPathEnv,
    path.join(process.cwd(), "google-service-account.json"),
    path.join(process.cwd(), "..", "google-service-account.json"),
    "/home/Dylan/Documentos/senati_pro/CRM/google-service-account.json",
  ].filter(Boolean) as string[];

  for (const p of possiblePaths) {
    if (fs.existsSync(p)) {
      try {
        const raw = fs.readFileSync(p, "utf-8");
        return normalizeServiceAccountCredentials(
          JSON.parse(raw) as ServiceAccountCredentials
        );
      } catch (err) {
        console.error(`Error reading credentials file at ${p}:`, err);
      }
    }
  }

  const diag = [
    parseFailureReason ? `parseError=${parseFailureReason}` : null,
    cfKeys.length > 0 ? `cfKeys=${cfKeys.join(",")}` : null,
  ]
    .filter(Boolean)
    .join(" | ");

  throw new Error(
    `No se encontraron credenciales de Google Service Account (GOOGLE_SERVICE_ACCOUNT_JSON o google-service-account.json).${diag ? ` [${diag}]` : ""}`
  );
}

function base64url(input: string | Buffer): string {
  const buf = typeof input === "string" ? Buffer.from(input, "utf-8") : input;
  return buf
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

export async function getDriveAccessToken(): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.expiresAt > now + 60) {
    return cachedToken.token;
  }

  const creds = await loadCredentials();
  const header = { alg: "RS256", typ: "JWT" };
  const claim = {
    iss: creds.client_email,
    scope: "https://www.googleapis.com/auth/drive.readonly https://www.googleapis.com/auth/drive",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  };

  const signInput = `${base64url(JSON.stringify(header))}.${base64url(JSON.stringify(claim))}`;
  const signer = crypto.createSign("RSA-SHA256");
  signer.update(signInput);
  const signature = signer.sign(creds.private_key);
  const jwt = `${signInput}.${base64url(signature)}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion: jwt,
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    console.error("Error obteniendo token de Google:", data);
    throw new Error(data.error_description || "Error al autenticar con Google Cloud.");
  }

  cachedToken = {
    token: data.access_token,
    expiresAt: now + Number(data.expires_in || 3600),
  };

  return data.access_token;
}

async function getDriveRootConfig() {
  const rootId =
    (await getRuntimeEnvVar("GOOGLE_DRIVE_ROOT_FOLDER_ID")) ||
    "1TrBDL3CPlMBL4wFYMexG5VgxX8LQWhm8";
  const rootNameEnv = await getRuntimeEnvVar("GOOGLE_DRIVE_ROOT_FOLDER_NAME");
  return { rootId, rootNameEnv };
}

export async function fetchDriveItems(
  folderId?: string | null,
  searchQuery?: string | null
): Promise<DriveFolderResponse> {
  const token = await getDriveAccessToken();
  const { rootId: defaultRootId, rootNameEnv } = await getDriveRootConfig();
  const targetFolderId = folderId && folderId !== "root" ? folderId : defaultRootId;

  // 1. Obtener detalles de la carpeta actual
  let currentName = rootNameEnv || "Carpeta Raíz Drive";
  try {
    const metaRes = await fetch(
      `https://www.googleapis.com/drive/v3/files/${targetFolderId}?fields=id,name,parents&supportsAllDrives=true`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (metaRes.ok) {
      const meta = await metaRes.json();
      currentName = meta.name || currentName;
    }
  } catch {
    // Mantener fallback
  }

  // 2. Construir query de archivos
  let q = `'${targetFolderId}' in parents and trashed=false`;
  if (searchQuery && searchQuery.trim().length > 0) {
    const escaped = searchQuery.replace(/'/g, "\\'");
    q = `'${targetFolderId}' in parents and trashed=false and name contains '${escaped}'`;
  }

  const queryUrl = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
    q
  )}&fields=files(id,name,mimeType,webViewLink,size,modifiedTime)&orderBy=folder,name&pageSize=100&supportsAllDrives=true&includeItemsFromAllDrives=true`;

  const listRes = await fetch(queryUrl, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });

  if (!listRes.ok) {
    const errData = await listRes.json().catch(() => ({}));
    throw new Error(errData.error?.message || "Error al consultar Google Drive.");
  }

  const listData = await listRes.json();
  const rawFiles: any[] = listData.files || [];

  const items: DriveApiItem[] = rawFiles.map((f) => ({
    id: f.id,
    name: f.name,
    mimeType: f.mimeType,
    isFolder: f.mimeType === "application/vnd.google-apps.folder",
    webViewLink:
      f.webViewLink ||
      (f.mimeType === "application/vnd.google-apps.folder"
        ? `https://drive.google.com/drive/folders/${f.id}`
        : `https://drive.google.com/file/d/${f.id}/view`),
    modifiedTime: f.modifiedTime,
    size: f.size,
  }));

  // Ordenar: primero carpetas, luego alfabéticamente
  items.sort((a, b) => {
    if (a.isFolder && !b.isFolder) return -1;
    if (!a.isFolder && b.isFolder) return 1;
    return a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  });

  const rootBreadcrumbName =
    rootNameEnv ||
    (targetFolderId === defaultRootId
      ? currentName
      : defaultRootId === "1TrBDL3CPlMBL4wFYMexG5VgxX8LQWhm8"
      ? "04. OF CERCADO"
      : "Carpeta Raíz CRM");

  return {
    currentFolder: {
      id: targetFolderId,
      name: currentName,
    },
    breadcrumbs: [
      { id: defaultRootId, name: rootBreadcrumbName },
      ...(targetFolderId !== defaultRootId
        ? [{ id: targetFolderId, name: currentName }]
        : []),
    ],
    items,
  };
}

function normalizeDistrictName(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toUpperCase();
}

async function grantLinkReaderPermission(token: string, folderId: string): Promise<void> {
  try {
    await fetch(
      `https://www.googleapis.com/drive/v3/files/${folderId}/permissions?supportsAllDrives=true`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          role: "reader",
          type: "anyone",
          allowFileDiscovery: false,
        }),
      }
    );
  } catch (err) {
    console.error(`Error otorgando permiso de lectura a carpeta ${folderId}:`, err);
  }
}

export async function ensureCustomerFolder(
  districtName: string | undefined | null,
  customerLegalName: string
): Promise<{
  folderId: string;
  folderUrl: string;
  folderName: string;
  districtName: string;
  created: boolean;
}> {
  const token = await getDriveAccessToken();
  const { rootId } = await getDriveRootConfig();

  const targetDistrict = districtName?.trim() ? districtName.trim() : "VARIOS";
  const distNorm = normalizeDistrictName(targetDistrict);
  const custNameClean = customerLegalName.trim().toUpperCase();

  // 1. List district folders in root
  const distRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
      `'${rootId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`
    )}&fields=files(id,name)&pageSize=100&supportsAllDrives=true&includeItemsFromAllDrives=true`,
    { headers: { Authorization: `Bearer ${token}` } }
  );

  let districtFolderId: string | null = null;
  let resolvedDistrictName = targetDistrict;

  if (distRes.ok) {
    const { files: districts } = await distRes.json();
    const match = (districts || []).find((d: any) => {
      const nameNorm = normalizeDistrictName(d.name);
      return nameNorm === distNorm || nameNorm.includes(distNorm) || distNorm.includes(nameNorm);
    });
    if (match) {
      districtFolderId = match.id;
      resolvedDistrictName = match.name;
    }
  }

  // Si no existe la carpeta del distrito, crearla dentro de la sede
  if (!districtFolderId) {
    const newDistRes = await fetch(
      "https://www.googleapis.com/drive/v3/files?supportsAllDrives=true",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name: targetDistrict.toUpperCase(),
          mimeType: "application/vnd.google-apps.folder",
          parents: [rootId],
        }),
      }
    );
    if (!newDistRes.ok) {
      throw new Error("No se pudo crear la carpeta del distrito en Google Drive.");
    }
    const newDist = await newDistRes.json();
    districtFolderId = newDist.id;
    resolvedDistrictName = newDist.name;
  }

  // 2. Buscar si ya existe la carpeta del cliente en ese distrito
  const custRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(
      `'${districtFolderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false and name='${custNameClean.replace(/'/g, "\\'")}'`
    )}&fields=files(id,name,webViewLink)&pageSize=10&supportsAllDrives=true&includeItemsFromAllDrives=true`,
    { headers: { Authorization: `Bearer ${token}` } }
  );

  if (custRes.ok) {
    const { files: existingList } = await custRes.json();
    if (existingList && existingList.length > 0) {
      const existing = existingList[0];
      // Aseguramos que tenga el permiso de lectura para quien tenga el enlace
      await grantLinkReaderPermission(token, existing.id);
      return {
        folderId: existing.id,
        folderUrl: existing.webViewLink || `https://drive.google.com/drive/folders/${existing.id}`,
        folderName: existing.name,
        districtName: resolvedDistrictName,
        created: false,
      };
    }
  }

  // 3. Crear la carpeta del cliente en el distrito
  const createRes = await fetch(
    "https://www.googleapis.com/drive/v3/files?supportsAllDrives=true",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: custNameClean,
        mimeType: "application/vnd.google-apps.folder",
        parents: [districtFolderId],
      }),
    }
  );

  if (!createRes.ok) {
    const err = await createRes.json().catch(() => ({}));
    throw new Error(err.error?.message || "No se pudo crear la carpeta del cliente en Google Drive.");
  }

  const created = await createRes.json();
  const folderUrl = `https://drive.google.com/drive/folders/${created.id}`;

  // 4. Configurar automáticamente: "Cualquier persona con el enlace puede ser Lector"
  await grantLinkReaderPermission(token, created.id);

  return {
    folderId: created.id,
    folderUrl,
    folderName: created.name,
    districtName: resolvedDistrictName,
    created: true,
  };
}

