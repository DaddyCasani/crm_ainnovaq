"use client";

import { useEffect, useState, useMemo } from "react";
import {
  Folder,
  FolderOpen,
  File,
  FileText,
  FileSpreadsheet,
  Layers,
  Search,
  ChevronRight,
  ArrowLeft,
  RefreshCw,
  Check,
  HardDrive,
  LoaderCircle,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export interface DriveItem {
  id: string;
  name: string;
  url: string;
}

export type DrivePickMode = "file" | "folder";

interface DriveApiItem {
  id: string;
  name: string;
  mimeType: string;
  isFolder: boolean;
  webViewLink: string;
  modifiedTime?: string;
  size?: string;
}

interface DriveApiResponse {
  currentFolder: { id: string; name: string };
  breadcrumbs: Array<{ id: string; name: string }>;
  items: DriveApiItem[];
}

const ROOT_FOLDER = {
  id: "root",
  name: "Carpeta Raíz Drive",
};

export function DriveExplorerModal({
  open,
  onOpenChange,
  mode,
  onPick,
  onPickMultiple,
  multiSelect = false,
  initialFolderId,
  initialFolderName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: DrivePickMode;
  onPick?: (item: DriveItem) => void;
  onPickMultiple?: (items: DriveItem[]) => void;
  multiSelect?: boolean;
  initialFolderId?: string | null;
  initialFolderName?: string | null;
}) {
  const initialHistory = useMemo(() => {
    if (initialFolderId && initialFolderId !== ROOT_FOLDER.id) {
      return [
        ROOT_FOLDER,
        { id: initialFolderId, name: initialFolderName || "Carpeta del cliente" },
      ];
    }
    return [ROOT_FOLDER];
  }, [initialFolderId, initialFolderName]);

  const [history, setHistory] = useState<Array<{ id: string; name: string }>>(initialHistory);

  useEffect(() => {
    if (open) {
      setHistory(initialHistory);
    }
  }, [open, initialHistory]);

  const [search, setSearch] = useState("");
  const [items, setItems] = useState<DriveApiItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<DriveApiItem | null>(null);
  const [selectedMultiple, setSelectedMultiple] = useState<Map<string, DriveApiItem>>(new Map());

  const currentFolder = history[history.length - 1] ?? ROOT_FOLDER;

  async function loadFolder(folderId: string) {
    setIsLoading(true);
    setError(null);
    setSelectedItem(null);
    setSelectedMultiple(new Map());
    try {
      const res = await fetch(`/api/drive/files?folderId=${folderId}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "No se pudo cargar la carpeta de Drive.");
      }
      const data: DriveApiResponse = await res.json();
      const loadedItems = data.items || [];
      setItems(loadedItems);
      if (multiSelect && mode === "file") {
        const preselected = new Map<string, DriveApiItem>();
        for (const item of loadedItems) {
          if (!item.isFolder) {
            preselected.set(item.id, item);
          }
        }
        setSelectedMultiple(preselected);
      }
      if (data.currentFolder?.id) {
        setHistory((prev) => {
          const updated = prev.map((entry, idx) =>
            idx === 0 && entry.id === "root"
              ? data.breadcrumbs?.[0] ?? data.currentFolder
              : entry.id === folderId
                ? data.currentFolder
                : entry
          );
          const seen = new Set<string>();
          return updated.filter((entry) => {
            if (seen.has(entry.id)) return false;
            seen.add(entry.id);
            return true;
          });
        });
      }
    } catch (err: any) {
      setError(err.message || "Error al conectar con Google Drive.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    if (open) {
      loadFolder(currentFolder.id);
    } else {
      setSearch("");
      setSelectedItem(null);
      setSelectedMultiple(new Map());
    }
  }, [open, currentFolder.id]);

  function handleNavigate(folder: { id: string; name: string }) {
    setSearch("");
    setHistory((prev) => {
      const existingIndex = prev.findIndex((entry) => entry.id === folder.id);
      if (existingIndex !== -1) {
        return prev.slice(0, existingIndex + 1);
      }
      return [...prev, folder];
    });
  }

  function handleBack() {
    if (history.length > 1) {
      setSearch("");
      setHistory((prev) => prev.slice(0, -1));
    }
  }

  function handleBreadcrumbClick(index: number) {
    setSearch("");
    setHistory((prev) => prev.slice(0, index + 1));
  }

  function handleSelectCurrentFolder() {
    onPick?.({
      id: currentFolder.id,
      name: currentFolder.name,
      url: `https://drive.google.com/drive/folders/${currentFolder.id}`,
    });
    onOpenChange(false);
  }

  function handleConfirmPick(item: DriveApiItem) {
    onPick?.({
      id: item.id,
      name: item.name,
      url: item.webViewLink,
    });
    onOpenChange(false);
  }

  function toggleMultiItem(item: DriveApiItem) {
    setSelectedMultiple((prev) => {
      const next = new Map(prev);
      if (next.has(item.id)) {
        next.delete(item.id);
      } else {
        next.set(item.id, item);
      }
      return next;
    });
  }

  function handleSelectAllFiles(fileItems: DriveApiItem[]) {
    if (selectedMultiple.size === fileItems.length && fileItems.length > 0) {
      setSelectedMultiple(new Map());
    } else {
      const next = new Map<string, DriveApiItem>();
      fileItems.forEach((i) => next.set(i.id, i));
      setSelectedMultiple(next);
    }
  }

  function handleConfirmMultiple() {
    if (onPickMultiple) {
      onPickMultiple(
        Array.from(selectedMultiple.values()).map((item) => ({
          id: item.id,
          name: item.name,
          url: item.webViewLink || `https://drive.google.com/file/d/${item.id}/view`,
        }))
      );
    }
    onOpenChange(false);
  }

  const filteredItems = useMemo(() => {
    if (!search.trim()) return items;
    const term = search.toLowerCase();
    return items.filter((item) => item.name.toLowerCase().includes(term));
  }, [items, search]);

  function renderFileIcon(item: DriveApiItem) {
    if (item.isFolder) {
      return <Folder className="size-5 text-amber-500 shrink-0" />;
    }
    const lower = item.name.toLowerCase();
    if (lower.endsWith(".dwg") || lower.endsWith(".dxf")) {
      return <Layers className="size-5 text-blue-500 shrink-0" />;
    }
    if (lower.endsWith(".pdf")) {
      return <FileText className="size-5 text-rose-500 shrink-0" />;
    }
    if (lower.endsWith(".xlsx") || lower.endsWith(".xls") || lower.endsWith(".csv")) {
      return <FileSpreadsheet className="size-5 text-emerald-500 shrink-0" />;
    }
    if (lower.endsWith(".docx") || lower.endsWith(".doc")) {
      return <FileText className="size-5 text-sky-500 shrink-0" />;
    }
    return <File className="size-5 text-muted-foreground shrink-0" />;
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl w-[94vw] h-[86vh] max-h-[88vh] flex flex-col p-4 sm:p-6 gap-3">
        {/* HEADER */}
        <DialogHeader className="flex flex-row items-center justify-between gap-4 space-y-0 pb-3 border-b border-border shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="rounded-xl p-2.5 bg-primary/10 text-primary shrink-0">
              <HardDrive className="size-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <DialogTitle className="text-base font-semibold truncate">
                  Google Drive Institucional
                </DialogTitle>
                <Badge variant="outline" className="text-[11px] font-normal border-primary/20 text-primary">
                  Conexión Directa
                </Badge>
              </div>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {mode === "folder"
                  ? "Navega y elige la carpeta de la sede o cliente deseada."
                  : "Navega y selecciona el archivo o plano que deseas vincular."}
              </DialogDescription>
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-muted-foreground hover:text-foreground shrink-0"
            title="Recargar archivos"
            onClick={() => loadFolder(currentFolder.id)}
            disabled={isLoading}
          >
            <RefreshCw className={`size-4 ${isLoading ? "animate-spin" : ""}`} />
          </Button>
        </DialogHeader>

        {/* TOOLBAR: BREADCRUMBS & SEARCH */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 shrink-0">
          {/* Breadcrumbs */}
          <div className="flex items-center gap-1.5 overflow-x-auto max-w-full text-xs text-muted-foreground py-1">
            <Button
              variant="outline"
              size="sm"
              className="h-7 px-2 gap-1 text-xs shrink-0"
              disabled={history.length <= 1}
              onClick={handleBack}
              title="Volver a la carpeta anterior"
            >
              <ArrowLeft className="size-3.5" />
              <span>Atrás</span>
            </Button>
            <div className="flex items-center gap-1 overflow-x-auto min-w-0 whitespace-nowrap pl-1">
              {history.map((step, idx) => {
                const isLast = idx === history.length - 1;
                return (
                  <div key={`${step.id}-${idx}`} className="flex items-center gap-1">
                    {idx > 0 && <ChevronRight className="size-3 text-muted-foreground/60 shrink-0" />}
                    <button
                      type="button"
                      disabled={isLast}
                      onClick={() => handleBreadcrumbClick(idx)}
                      className={`truncate max-w-[140px] sm:max-w-[180px] rounded px-1.5 py-0.5 text-xs transition-colors ${
                        isLast
                          ? "font-semibold text-foreground bg-muted/60 pointer-events-none"
                          : "hover:text-foreground hover:underline"
                      }`}
                      title={step.name}
                    >
                      {step.name}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="absolute left-2.5 top-2.5 size-3.5 text-muted-foreground pointer-events-none" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre..."
              className="h-8 pl-8 text-xs bg-muted/20"
            />
          </div>
        </div>

        {/* MAIN LIST CONTAINER */}
        <div className="flex-1 min-h-0 bg-muted/15 rounded-xl border border-border overflow-y-auto">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-2.5">
              <LoaderCircle className="size-7 animate-spin text-primary" />
              <p className="text-xs text-muted-foreground font-medium">
                Consultando archivos de Google Drive...
              </p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-3">
              <div className="rounded-full bg-destructive/10 p-3 text-destructive">
                <AlertCircle className="size-6" />
              </div>
              <p className="text-sm font-medium text-destructive max-w-md">{error}</p>
              <Button
                variant="outline"
                size="sm"
                className="gap-2 text-xs"
                onClick={() => loadFolder(currentFolder.id)}
              >
                <RefreshCw className="size-3.5" />
                Reintentar
              </Button>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-8 text-center space-y-2 text-muted-foreground">
              <FolderOpen className="size-10 stroke-1" />
              <p className="text-xs font-medium">
                {search ? "No se encontraron archivos con ese término." : "Esta carpeta está vacía."}
              </p>
            </div>
          ) : (
            <>
              {multiSelect && mode === "file" && filteredItems.some((i) => !i.isFolder) && (
                <div className="flex items-center justify-between px-3 py-1.5 bg-muted/40 border-b border-border/60 text-xs shrink-0">
                  <span className="text-muted-foreground text-[11px]">
                    {selectedMultiple.size} de {filteredItems.filter((i) => !i.isFolder).length} archivo(s) seleccionados
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 text-[11px] px-2 text-primary font-medium hover:bg-primary/10"
                    onClick={() => handleSelectAllFiles(filteredItems.filter((i) => !i.isFolder))}
                  >
                    {selectedMultiple.size === filteredItems.filter((i) => !i.isFolder).length && selectedMultiple.size > 0
                      ? "Deseleccionar todos"
                      : "Seleccionar todos"}
                  </Button>
                </div>
              )}
              <div className="divide-y divide-border/60">
                {filteredItems.map((item) => {
                  const isSelected = multiSelect
                    ? selectedMultiple.has(item.id)
                    : selectedItem?.id === item.id;
                  const canPickItem =
                    (mode === "file" && !item.isFolder) || (mode === "folder" && item.isFolder);

                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between p-2.5 sm:px-4 text-xs transition-colors select-none ${
                        isSelected
                          ? "bg-primary/10 border-l-2 border-l-primary"
                          : "hover:bg-muted/40"
                      } ${item.isFolder ? "cursor-pointer" : canPickItem ? "cursor-pointer" : "opacity-60"}`}
                      onClick={() => {
                        if (item.isFolder) {
                          handleNavigate({ id: item.id, name: item.name });
                        } else if (canPickItem) {
                          if (multiSelect) {
                            toggleMultiItem(item);
                          } else {
                            setSelectedItem(item);
                          }
                        }
                      }}
                      onDoubleClick={() => {
                        if (item.isFolder) {
                          handleNavigate({ id: item.id, name: item.name });
                        } else if (mode === "file") {
                          if (multiSelect) {
                            toggleMultiItem(item);
                          } else {
                            handleConfirmPick(item);
                          }
                        }
                      }}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                        {multiSelect && !item.isFolder && (
                          <Checkbox
                            checked={selectedMultiple.has(item.id)}
                            onCheckedChange={() => toggleMultiItem(item)}
                            onClick={(e) => e.stopPropagation()}
                            className="size-4 shrink-0"
                          />
                        )}
                        {renderFileIcon(item)}
                        <span className="truncate font-medium text-foreground">
                          {item.name}
                        </span>
                        {item.name.toLowerCase().endsWith(".dwg") && (
                          <Badge variant="secondary" className="text-[10px] py-0 px-1.5 h-4">
                            CAD
                          </Badge>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.isFolder ? (
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            {mode === "folder" && (
                              <Button
                                size="sm"
                                variant="outline"
                                className="h-7 px-2 text-[11px] gap-1 hover:bg-primary hover:text-primary-foreground"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleConfirmPick(item);
                                }}
                              >
                                <Check className="size-3" />
                                <span>Elegir</span>
                              </Button>
                            )}
                            <ChevronRight className="size-4 opacity-50" />
                          </div>
                        ) : multiSelect ? (
                          <Button
                            size="sm"
                            variant={isSelected ? "default" : "outline"}
                            className="h-7 px-2.5 text-[11px] gap-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleMultiItem(item);
                            }}
                          >
                            <Check className="size-3" />
                            <span>{isSelected ? "Marcado" : "Marcar"}</span>
                          </Button>
                        ) : mode === "file" ? (
                          <Button
                            size="sm"
                            variant={isSelected ? "default" : "outline"}
                            className="h-7 px-2.5 text-[11px] gap-1"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleConfirmPick(item);
                            }}
                          >
                            <Check className="size-3" />
                            <span>Seleccionar</span>
                          </Button>
                        ) : (
                          <span className="text-[11px] text-muted-foreground italic">
                            Archivo
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* FOOTER */}
        <DialogFooter className="flex flex-col sm:flex-row items-center justify-between gap-2.5 pt-2 border-t border-border shrink-0">
          <div className="text-xs text-muted-foreground w-full sm:w-auto truncate">
            {multiSelect && mode === "file" ? (
              selectedMultiple.size > 0 ? (
                <span>
                  Has marcado <strong className="text-foreground">{selectedMultiple.size}</strong> archivo(s) para vincular.
                </span>
              ) : (
                <span>Marca las casillas de los archivos que deseas agregar.</span>
              )
            ) : mode === "folder" ? (
              <span>
                Carpeta actual: <strong className="text-foreground">{currentFolder.name}</strong>
              </span>
            ) : selectedItem ? (
              <span>
                Seleccionado: <strong className="text-foreground">{selectedItem.name}</strong>
              </span>
            ) : (
              <span>Haz doble clic en un archivo para seleccionarlo directamente.</span>
            )}
          </div>

          <div className="flex items-center justify-end gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              className="text-xs h-8"
              onClick={() => onOpenChange(false)}
            >
              Cancelar
            </Button>
            {multiSelect && mode === "file" ? (
              <Button
                variant="default"
                size="sm"
                className="text-xs h-8 gap-1.5 font-medium"
                disabled={selectedMultiple.size === 0}
                onClick={handleConfirmMultiple}
              >
                <Check className="size-3.5" />
                <span>
                  {selectedMultiple.size > 0
                    ? `Vincular (${selectedMultiple.size}) archivo${selectedMultiple.size > 1 ? "s" : ""}`
                    : "Selecciona archivos"}
                </span>
              </Button>
            ) : mode === "folder" ? (
              <Button
                variant="default"
                size="sm"
                className="text-xs h-8 gap-1.5 font-medium"
                onClick={handleSelectCurrentFolder}
              >
                <Check className="size-3.5" />
                <span>Elegir esta carpeta</span>
              </Button>
            ) : mode === "file" && selectedItem ? (
              <Button
                variant="default"
                size="sm"
                className="text-xs h-8 gap-1.5 font-medium"
                onClick={() => handleConfirmPick(selectedItem)}
              >
                <Check className="size-3.5" />
                <span>Confirmar archivo</span>
              </Button>
            ) : null}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
