"use client";

import { useState } from "react";
import { HardDrive } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DriveExplorerModal,
  type DriveItem,
  type DrivePickMode,
} from "@/features/google/drive-explorer-modal";

export type { DriveItem, DrivePickMode };

export function DrivePickerButton({
  mode,
  onPick,
  onPickMultiple,
  multiSelect = false,
  label = "Elegir de Google Drive",
  initialFolderId,
  initialFolderName,
  variant = "outline",
  className,
}: {
  mode: DrivePickMode;
  onPick?: (item: DriveItem) => void;
  onPickMultiple?: (items: DriveItem[]) => void;
  multiSelect?: boolean;
  label?: string;
  initialFolderId?: string | null;
  initialFolderName?: string | null;
  variant?: "outline" | "default" | "secondary" | "ghost";
  className?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        type="button"
        variant={variant}
        onClick={() => setOpen(true)}
        className={className || "gap-2 text-xs h-9"}
      >
        <HardDrive className="size-4" aria-hidden />
        {label}
      </Button>

      <DriveExplorerModal
        open={open}
        onOpenChange={setOpen}
        mode={mode}
        onPick={onPick}
        onPickMultiple={onPickMultiple}
        multiSelect={multiSelect}
        initialFolderId={initialFolderId}
        initialFolderName={initialFolderName}
      />
    </>
  );
}

// The CRM never changes sharing permissions on Drive. Whether a client may open a file is a
// business decision (who sees what), so the team is only reminded to check it before dispatching.
export function DriveShareNotice({ kind = "file" }: { kind?: "file" | "folder" }) {
  return (
    <p className="text-xs text-muted-foreground">
      {kind === "folder"
        ? "Verifica que la carpeta esté compartida con el cliente antes de despachar."
        : "Verifica que el archivo esté compartido con el cliente antes de despachar."}
    </p>
  );
}
