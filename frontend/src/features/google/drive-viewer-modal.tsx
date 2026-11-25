"use client";

import { ExternalLink, Folder, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function extractDriveFolderId(url: string): string | null {
  if (!url) return null;
  const match = url.match(/\/folders\/([a-zA-Z0-9_-]+)/) || url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

export function extractDriveFileId(url: string): string | null {
  if (!url) return null;
  const match =
    url.match(/\/(?:file|document|spreadsheets|presentation|forms)\/d\/([a-zA-Z0-9_-]+)/) ||
    url.match(/\/d\/([a-zA-Z0-9_-]+)/) ||
    url.match(/[?&]id=([a-zA-Z0-9_-]+)/);
  return match ? match[1] : null;
}

export function getDriveEmbedUrl(url: string, type: "folder" | "file" = "file"): string | null {
  if (!url) return null;

  if (type === "folder") {
    const folderId = extractDriveFolderId(url);
    return folderId ? `https://drive.google.com/embeddedfolderview?id=${folderId}#list` : null;
  }

  const fileId = extractDriveFileId(url);
  if (fileId) {
    // Usamos siempre el visor universal de Google Drive (https://drive.google.com/file/d/{id}/preview).
    // Evita usar docs.google.com/document/.../preview porque intenta inicializar la suite completa
    // del editor de Google Docs, que se congela indefinidamente en iframes por restricciones
    // de cookies de terceros y almacenamiento entre dominios. El visor de Drive carga al instante.
    return `https://drive.google.com/file/d/${fileId}/preview`;
  }

  if (url.startsWith("/")) {
    return url;
  }

  return null;
}

export function DriveViewerModal({
  open,
  onOpenChange,
  title,
  url,
  type = "folder",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  url: string;
  type?: "folder" | "file";
}) {
  const isLocalUpload = url ? url.startsWith("/") : false;
  const embedUrl = getDriveEmbedUrl(url, type);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-6xl w-[94vw] h-[90vh] max-h-[92vh] flex flex-col p-4 sm:p-6 gap-3">
        <DialogHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-3 border-b border-border shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="rounded-lg p-2 bg-primary/10 text-primary shrink-0">
              {type === "folder" ? (
                <Folder className="size-5" />
              ) : (
                <FileText className="size-5" />
              )}
            </div>
            <div className="min-w-0">
              <DialogTitle className="text-base font-semibold truncate max-w-lg sm:max-w-xl">
                {title}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {type === "folder"
                  ? "Explorador de carpeta institucional — Puedes navegar y abrir archivos"
                  : isLocalUpload
                  ? "Documento / Plano subido al servidor del CRM"
                  : "Visor de plano y documento institucional"}
              </DialogDescription>
            </div>
          </div>
          <div className="flex items-center gap-2 pr-6 shrink-0">
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs h-8"
              onClick={() => window.open(url, "_blank")}
            >
              <ExternalLink className="size-3.5" />
              {isLocalUpload ? "Abrir archivo" : "Abrir en Drive"}
            </Button>
          </div>
        </DialogHeader>

        <div className="flex-1 w-full bg-muted/20 rounded-xl overflow-hidden border border-border relative min-h-0">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              className="w-full h-full border-0 rounded-xl"
              allow="autoplay"
              loading="lazy"
              title={title}
            />
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-center p-6 space-y-3">
              <p className="text-sm font-medium text-muted-foreground">
                No se pudo generar el visor embebido para este enlace de Drive.
              </p>
              <Button
                variant="default"
                size="sm"
                onClick={() => window.open(url, "_blank")}
              >
                Abrir en pestaña externa
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
