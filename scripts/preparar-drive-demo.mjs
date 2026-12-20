#!/usr/bin/env node
/**
 * Sincroniza la estructura de carpetas (Distrito / Cliente) en TU Google Drive
 * personal usando la Service Account del CRM y genera `scripts/sync_drive_folders.sql`
 * para vincular los 10 clientes del seed limpio (`scripts/seed_produccion_ainnovaq.sql`)
 * con carpetas reales sobre las que tienes permiso total de subida y edicion.
 *
 * Uso:
 *   node scripts/preparar-drive-demo.mjs --root-id=<TU_CARPETA_ID>
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const CORPORATE_ROOT_ID = "1TrBDL3CPlMBL4wFYMexG5VgxX8LQWhm8";

const DEMO_CUSTOMERS = [
  { documentNumber: "20456789123", district: "Yanahuara", legalName: "Constructora Los Andes SAC" },
  { documentNumber: "20601234891", district: "Cayma", legalName: "Inmobiliaria Misti Sur EIRL" },
  { documentNumber: "78865623", district: "Cayma", legalName: "Raquel Coaquira Mamani" },
  { documentNumber: "46765342", district: "Cerro Colorado", legalName: "Juan Marco Quispe Condori" },
  { documentNumber: "20558901234", district: "Cercado", legalName: "Inversiones El Mirador del Chili SAC" },
  {
    documentNumber: "20609988776",
    district: "Jose Luis Bustamante y Rivero",
    legalName: "Clinica Dental Sonrisa Arequipa EIRL",
  },
  { documentNumber: "44821905", district: "Miraflores", legalName: "Maria Fernanda Lopez Paredes" },
  { documentNumber: "76837209", district: "Uchumayo", legalName: "Leon Larregui Gutierrez" },
  {
    documentNumber: "20604455123",
    district: "Alto Selva Alegre",
    legalName: "Consorcio Habitacional Selva Alegre SAC",
  },
  { documentNumber: "20498112233", district: "Cercado", legalName: "Estudio Juridico Valdivia & Asociados" },
  { documentNumber: "20607711229", district: "Cerro Colorado", legalName: "Grupo Constructor Arequipa Norte SAC" },
  { documentNumber: "29645120", district: "Cercado", legalName: "Edgar Wilfredo Apaza Chavez" },
  { documentNumber: "20539182736", district: "Cercado", legalName: "Hoteles & Suites El Sillares SAC" },
  { documentNumber: "41982345", district: "Yanahuara", legalName: "Carmen Rosa Bellido Fuentes" },
  { documentNumber: "20608833441", district: "Cercado", legalName: "Corporacion Medica Santa Fe EIRL" },
  { documentNumber: "45129876", district: "Paucarpata", legalName: "Jorge Luis Huamani Ccanto" },
  { documentNumber: "20455190823", district: "Cercado", legalName: "Agroindustrial Valle de Majes SAC" },
  {
    documentNumber: "71234908",
    district: "Jose Luis Bustamante y Rivero",
    legalName: "Lucero Milagros Torres Vilca",
  },
  { documentNumber: "29418765", district: "Mariano Melgar", legalName: "Victor Raul Paredes Zegarra" },
  { documentNumber: "20610293847", district: "Sachaca", legalName: "Desarrolladora Residencial Sachaca SAC" },
  { documentNumber: "43781290", district: "Yanahuara", legalName: "Patricia Elena Nina Condori" },
  { documentNumber: "20512903481", district: "Yanahuara", legalName: "Restaurante Tradicion Arequipena EIRL" },
  {
    documentNumber: "47890123",
    district: "Jose Luis Bustamante y Rivero",
    legalName: "Kevin Alexander Choquehuanca",
  },
  { documentNumber: "20603319874", district: "Cerro Colorado", legalName: "Almacenes Logisticos del Sur SAC" },
  { documentNumber: "40192837", district: "Cercado", legalName: "Rosa Angelica Mamani Quispe" },
];

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..");

function parseArgs(argv) {
  const args = {};
  for (const item of argv) {
    if (item.startsWith("--root-id=")) {
      args.rootId = item.slice("--root-id=".length).trim();
    } else if (item === "--force-corporate") {
      args.forceCorporate = true;
    }
  }
  return args;
}

function loadServiceAccount() {
  const inline = process.env.GOOGLE_SERVICE_ACCOUNT_JSON?.trim();
  if (inline) {
    const parsed = JSON.parse(inline);
    if (typeof parsed.private_key === "string") {
      parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
    }
    return parsed;
  }

  const candidates = [
    process.env.GOOGLE_SERVICE_ACCOUNT_KEY_PATH,
    path.join(repoRoot, "google-service-account.json"),
    path.join(repoRoot, "frontend", "google-service-account.json"),
  ].filter(Boolean);

  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      const parsed = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      if (typeof parsed.private_key === "string") {
        parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
      }
      return parsed;
    }
  }

  throw new Error("No se encontro google-service-account.json ni GOOGLE_SERVICE_ACCOUNT_JSON.");
}

async function getAccessToken(creds) {
  const now = Math.floor(Date.now() / 1000);
  const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
  const claim = Buffer.from(
    JSON.stringify({
      iss: creds.client_email,
      scope: "https://www.googleapis.com/auth/drive",
      aud: creds.token_uri || "https://oauth2.googleapis.com/token",
      exp: now + 3600,
      iat: now,
    })
  ).toString("base64url");

  const signer = crypto.createSign("RSA-SHA256");
  signer.update(`${header}.${claim}`);
  const signature = signer.sign(creds.private_key, "base64url");
  const assertion = `${header}.${claim}.${signature}`;

  const res = await fetch(creds.token_uri || "https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!res.ok) {
    throw new Error(`Error autenticando Service Account: ${await res.text()}`);
  }
  const data = await res.json();
  return data.access_token;
}

async function findFolder(token, name, parentId) {
  const escaped = name.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const q = `name='${escaped}' and '${parentId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`;
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=files(id,name,webViewLink)&supportsAllDrives=true&includeItemsFromAllDrives=true`;
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`Error buscando carpeta '${name}': ${await res.text()}`);
  const data = await res.json();
  return data.files?.[0] || null;
}

async function createFolder(token, name, parentId) {
  const res = await fetch(
    "https://www.googleapis.com/drive/v3/files?fields=id,name,webViewLink&supportsAllDrives=true",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name,
        mimeType: "application/vnd.google-apps.folder",
        parents: [parentId],
      }),
    }
  );
  if (!res.ok) throw new Error(`Error creando carpeta '${name}': ${await res.text()}`);
  return res.json();
}

async function grantLinkReader(token, fileId) {
  const res = await fetch(
    `https://www.googleapis.com/drive/v3/files/${fileId}/permissions?supportsAllDrives=true`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ type: "anyone", role: "reader" }),
    }
  );
  if (!res.ok && res.status !== 409) {
    console.warn(`Aviso: no se pudo asignar permiso publico de lectura a ${fileId}: ${await res.text()}`);
  }
}

async function getOrCreateFolder(token, name, parentId) {
  const existing = await findFolder(token, name, parentId);
  if (existing) {
    return existing;
  }
  const created = await createFolder(token, name, parentId);
  return {
    ...created,
    webViewLink: created.webViewLink || `https://drive.google.com/drive/folders/${created.id}`,
  };
}

function sqlString(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const rootId = args.rootId || process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID?.trim();

  const creds = loadServiceAccount();
  if (!rootId) {
    console.error("Falta indicar tu carpeta raiz de Google Drive personal.");
    console.error("Ejemplo: node scripts/preparar-drive-demo.mjs --root-id=1AbCdEfGhIjKlMnOp");
    console.error(`Recuerda compartir esa carpeta con ${creds.client_email} como EDITOR.`);
    process.exit(1);
  }

  if (rootId === CORPORATE_ROOT_ID && !args.forceCorporate) {
    console.error("Abortado: el ID ingresado corresponde a la carpeta corporativa (04. OF CERCADO).");
    console.error("Crea una carpeta nueva en TU Google Drive personal, compartela como Editor con:");
    console.error(`  ${creds.client_email}`);
    console.error("y vuelve a ejecutar este script pasando ese nuevo --root-id=...");
    process.exit(1);
  }

  const token = await getAccessToken(creds);
  const rootRes = await fetch(
    `https://www.googleapis.com/drive/v3/files/${rootId}?fields=id,name,mimeType,capabilities&supportsAllDrives=true`,
    { headers: { Authorization: `Bearer ${token}` } }
  );
  if (!rootRes.ok) {
    console.error(`No se pudo acceder a la carpeta ${rootId}.`);
    console.error(`Verifica que este compartida como EDITOR con: ${creds.client_email}`);
    console.error(await rootRes.text());
    process.exit(1);
  }

  const rootMeta = await rootRes.json();
  console.log(`Carpeta raiz verificada: "${rootMeta.name}" (${rootMeta.id})`);

  const districtCache = new Map();
  const sqlLines = [
    "-- Generado automaticamente por scripts/preparar-drive-demo.mjs",
    `-- Carpeta raiz: ${rootMeta.name} (${rootMeta.id})`,
    "BEGIN;",
    "",
  ];

  for (const customer of DEMO_CUSTOMERS) {
    let districtFolder = districtCache.get(customer.district);
    if (!districtFolder) {
      districtFolder = await getOrCreateFolder(token, customer.district, rootId);
      districtCache.set(customer.district, districtFolder);
      console.log(`  [Distrito] ${customer.district} -> ${districtFolder.id}`);
    }

    const folder = await getOrCreateFolder(token, customer.legalName, districtFolder.id);
    const folderUrl = folder.webViewLink || `https://drive.google.com/drive/folders/${folder.id}`;
    await grantLinkReader(token, folder.id);
    console.log(`    [Cliente] ${customer.legalName} -> ${folderUrl}`);

    sqlLines.push(
      `UPDATE customers SET drive_folder_id = ${sqlString(folder.id)}, drive_folder_url = ${sqlString(folderUrl)} WHERE document_number = ${sqlString(customer.documentNumber)};`
    );
    sqlLines.push(
      `UPDATE deliverables d SET file_url = ${sqlString(folderUrl)} FROM contracted_services s JOIN customers c ON s.customer_id = c.id WHERE d.service_id = s.id AND c.document_number = ${sqlString(customer.documentNumber)};`
    );
    sqlLines.push(
      `UPDATE dispatches dp SET drive_folder_url = ${sqlString(folderUrl)} FROM contracted_services s JOIN customers c ON s.customer_id = c.id WHERE dp.service_id = s.id AND c.document_number = ${sqlString(customer.documentNumber)};`
    );
    sqlLines.push("");
  }

  sqlLines.push("COMMIT;");
  const outputSqlPath = path.join(repoRoot, "scripts", "sync_drive_folders.sql");
  fs.writeFileSync(outputSqlPath, sqlLines.join("\n"), "utf-8");

  console.log("\nListo. Se genero scripts/sync_drive_folders.sql");
  console.log("Siguientes pasos:");
  console.log(`1. En tu frontend (.env.local / Cloudflare):`);
  console.log(`   GOOGLE_DRIVE_ROOT_FOLDER_ID=${rootMeta.id}`);
  console.log(`   GOOGLE_DRIVE_ROOT_FOLDER_NAME=${rootMeta.name}`);
  console.log(`2. En tu PostgreSQL (despues de seed_produccion_ainnovaq.sql), ejecuta:`);
  console.log(`   psql "$DATABASE_URL" -f scripts/sync_drive_folders.sql`);
}

main().catch((err) => {
  console.error("Error:", err.message || err);
  process.exit(1);
});
