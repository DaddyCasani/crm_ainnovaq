"use client";

import { useMemo, useState, useDeferredValue, useCallback, useRef, useEffect, memo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { Inbox, MoreHorizontal, File, ExternalLink, Pen, Trash2, Eye, Search, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { DriveViewerModal } from "@/features/google/drive-viewer-modal";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/empty-state";
import { useAuth } from "@/features/auth/auth-provider";
import { CreateDeliverableDialog } from "@/features/deliverables/create-deliverable-dialog";
import { EditDeliverableDialog } from "@/features/deliverables/edit-deliverable-dialog";

export function deliverableStatusLabel(status: DeliverableStatus): string {
  const map: Record<DeliverableStatus, string> = {
    PENDING_GENERATION: "Pendiente",
    IN_REVIEW: "En revisión",
    SENT: "Enviado",
    SIGNED: "Firmado",
  };
  return map[status];
}

export function deliverableTypeLabel(type: DeliverableBoardItem["type"]): string {
  const map: Record<DeliverableBoardItem["type"], string> = {
    CAD_PLAN: "Plano CAD",
    VR_MODEL_360: "Modelo 3D (360)",
    SUNARP_FILE: "Expediente SUNARP",
    MUNICIPAL_LICENSE: "Licencia Municipal",
    OTHER: "Otro",
  };
  return map[type];
}
import {
  changeDeliverableStatus,
  deleteDeliverable,
  deliverableKeys,
  listDeliverables,
} from "@/features/deliverables/services/deliverables.api";
import { serviceFileHref } from "@/features/services/ownership";
import { serviceKeys } from "@/features/services/services/services.api";
import { errorMessage } from "@/lib/api";
import type { DeliverableBoardItem, DeliverableStatus } from "@/lib/types";

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

function getPreviewUrl(url: string) {
  if (url.includes("drive.google.com/file/d/") && !url.includes("/preview")) {
    return url.replace(/\/view.*$/, "/preview");
  }
  return url;
}

type Column = {
  status: DeliverableStatus;
  title: string;
  shortTitle: string;
  counterClass: string;
  moves: { to: DeliverableStatus; label: string }[];
};

const COLUMNS: Column[] = [
  {
    status: "PENDING_GENERATION",
    title: "Pendientes por generar",
    shortTitle: "Pendientes",
    counterClass: "bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-300",
    moves: [{ to: "IN_REVIEW", label: "Enviar a revisión" }],
  },
  {
    status: "IN_REVIEW",
    title: "En revisión por el cliente",
    shortTitle: "En revisión",
    counterClass: "bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-300",
    moves: [
      { to: "PENDING_GENERATION", label: "Devolver a pendientes" },
      { to: "SIGNED", label: "Marcar como firmado" },
    ],
  },
  {
    status: "SENT",
    title: "Enviados y finalizados",
    shortTitle: "Enviados",
    counterClass: "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-300",
    moves: [{ to: "SIGNED", label: "Marcar como firmado" }],
  },
  {
    status: "SIGNED",
    title: "Firmados por el cliente",
    shortTitle: "Firmados",
    counterClass: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-300",
    moves: [],
  },
];

const DeliverableCard = memo(function DeliverableCard({
  item,
  onEdit,
  onDelete,
  onPreview,
}: {
  item: DeliverableBoardItem;
  onEdit: (item: DeliverableBoardItem) => void;
  onDelete: (item: DeliverableBoardItem) => void;
  onPreview: (item: DeliverableBoardItem) => void;
}) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const editable = user?.role === "ADMIN";

  const moveMutation = useMutation({
    mutationFn: (to: DeliverableStatus) => changeDeliverableStatus(item.id, to),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: deliverableKeys.all }),
  });

  const column = COLUMNS.find((c) => c.status === item.status);
  const moves = column?.moves ?? [];

  return (
    <article className="flex flex-col justify-between rounded-xl border border-border bg-background p-4 shadow-sm">
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          <Badge variant="secondary" className="mb-2">{deliverableTypeLabel(item.type)}</Badge>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-6 w-6 -mr-2 -mt-2">
                <span className="sr-only">Opciones</span>
                <MoreHorizontal className="h-4 w-4 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {editable ? (
                <DropdownMenuItem onSelect={() => onEdit(item)}>Editar detalles</DropdownMenuItem>
              ) : null}
              {moves.map((move) => (
                <DropdownMenuItem key={move.to} onSelect={() => moveMutation.mutate(move.to)}>
                  {move.label}
                </DropdownMenuItem>
              ))}
              {editable ? (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onSelect={() => onDelete(item)}>
                    Eliminar archivo
                  </DropdownMenuItem>
                </>
              ) : null}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <p className="font-medium text-sm line-clamp-2" title={item.fileName}>
          {item.fileName}
        </p>
        <div className="mt-2 flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${column?.counterClass?.split(' ')[0]}`} />
          <p className="text-xs text-muted-foreground">
            {deliverableStatusLabel(item.status)}
          </p>
        </div>
        <p className="text-xs text-muted-foreground mt-1">
          Subido: {formatDate(item.uploadedAt)}
        </p>
        {moveMutation.isError ? (
          <p className="text-xs text-destructive mt-1">
            Error al mover
          </p>
        ) : null}
      </div>
      
      <div className="mt-4 flex gap-2">
        <Button
          variant="default"
          size="sm"
          className="flex-1 gap-1.5 text-xs"
          onClick={() => onPreview(item)}
        >
          <Eye className="w-3.5 h-3.5" />
          Ver en CRM
        </Button>
        <Button variant="outline" size="sm" className="px-2.5" asChild title="Abrir en Google Drive">
          <a href={getPreviewUrl(item.fileUrl)} target="_blank" rel="noreferrer">
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </Button>
      </div>
    </article>
  );
});

function DeleteDeliverableDialog({
  item,
  onClose,
}: {
  item: DeliverableBoardItem | null;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const deleteMutation = useMutation({
    mutationFn: () => deleteDeliverable(item!.id),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: deliverableKeys.all }),
        queryClient.invalidateQueries({ queryKey: serviceKeys.deliverables(item!.serviceId) }),
      ]);
      onClose();
    },
  });

  return (
    <Dialog open={item !== null} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Eliminar entregable</DialogTitle>
          <DialogDescription>
            {item
              ? `Se quitará «${item.fileName}» de ${item.serviceCode}. Esta acción no se puede deshacer.`
              : "Esta acción no se puede deshacer."}
          </DialogDescription>
        </DialogHeader>
        {deleteMutation.isError ? (
          <p className="text-sm text-destructive" role="alert">
            {errorMessage(deleteMutation.error, "No se pudo eliminar el entregable.")}
          </p>
        ) : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={deleteMutation.isPending}
            onClick={() => deleteMutation.mutate()}
          >
            {deleteMutation.isPending ? "Eliminando..." : "Eliminar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function DeliverablesBoard() {
  const [editing, setEditing] = useState<DeliverableBoardItem | null>(null);
  const [deleting, setDeleting] = useState<DeliverableBoardItem | null>(null);
  const [previewItem, setPreviewItem] = useState<DeliverableBoardItem | null>(null);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search);

  const [openValues, setOpenValues] = useState<string[]>([]);
  const initializedRef = useRef(false);

  const handleEdit = useCallback((item: DeliverableBoardItem) => setEditing(item), []);
  const handleDelete = useCallback((item: DeliverableBoardItem) => setDeleting(item), []);
  const handlePreview = useCallback((item: DeliverableBoardItem) => setPreviewItem(item), []);

  const { data, isPending, isError } = useQuery({
    queryKey: deliverableKeys.list(),
    queryFn: () => listDeliverables({ size: 1000 }), // fetch all to group
  });

  const grouped = useMemo(() => {
    const items = data?.content ?? [];
    const map = new Map<number, DeliverableBoardItem[]>();
    for (const item of items) {
      if (!map.has(item.serviceId)) {
        map.set(item.serviceId, []);
      }
      map.get(item.serviceId)!.push(item);
    }
    return Array.from(map.entries()).map(([serviceId, items]) => ({
      serviceId,
      serviceCode: items[0].serviceCode,
      customerName: items[0].customerName,
      customerId: items[0].customerId,
      items,
    }));
  }, [data?.content]);

  useEffect(() => {
    if (!initializedRef.current && grouped.length > 0) {
      setOpenValues(grouped.map((g) => g.serviceCode));
      initializedRef.current = true;
    }
  }, [grouped]);

  const filteredGroups = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    if (!q) return grouped;
    return grouped.filter((group) => {
      const matchCustomer = group.customerName.toLowerCase().includes(q);
      const matchService = group.serviceCode.toLowerCase().includes(q);
      const matchFile = group.items.some((item) =>
        item.fileName.toLowerCase().includes(q)
      );
      return matchCustomer || matchService || matchFile;
    });
  }, [grouped, deferredSearch]);

  const isSearching = deferredSearch.trim().length > 0;
  const activeAccordionValues = isSearching
    ? filteredGroups.map((g) => g.serviceCode)
    : openValues;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por cliente, empresa, municipio o archivo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <CreateDeliverableDialog />
      </div>

      {isPending ? (
        <div className="space-y-4">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      ) : null}

      {isError ? (
        <p className="py-10 text-center text-sm text-destructive">
          No se pudieron cargar los entregables.
        </p>
      ) : null}

      {!isPending && !isError && filteredGroups.length === 0 ? (
        <EmptyState
          icon={File}
          title={
            search
              ? "No se encontraron expedientes que coincidan con la búsqueda"
              : "Aún no hay entregables subidos"
          }
        />
      ) : null}

      {!isPending && !isError && filteredGroups.length > 0 ? (
        <Accordion
          type="multiple"
          value={activeAccordionValues}
          onValueChange={isSearching ? undefined : setOpenValues}
          className="space-y-4"
        >
          {filteredGroups.map((group) => (
            <AccordionItem key={group.serviceId} value={group.serviceCode} className="border border-border rounded-xl bg-card px-4 overflow-hidden">
              <AccordionTrigger className="hover:no-underline py-4">
                <div className="flex flex-col items-start gap-1 text-left">
                  <p className="font-semibold text-base">
                    Expediente: {group.customerName}
                  </p>
                  <p className="text-sm text-muted-foreground font-normal">
                    Servicio {group.serviceCode} · {group.items.length} archivo(s) en total
                  </p>
                </div>
              </AccordionTrigger>
              <AccordionContent className="pt-2 pb-6 border-t border-border">
                <div className="flex items-center justify-between pb-3 border-b border-border/40">
                  <span className="text-xs text-muted-foreground font-medium">
                    Archivos del expediente ({group.items.length})
                  </span>
                  <CreateDeliverableDialog
                    initialServiceId={group.serviceId}
                    initialCustomerId={group.customerId}
                    trigger={
                      <Button size="sm" variant="outline" className="gap-1.5 h-8 text-xs">
                        <Plus className="size-3.5" />
                        <span>Agregar archivo a este expediente</span>
                      </Button>
                    }
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-4">
                  {group.items.map((item) => (
                    <DeliverableCard
                      key={item.id}
                      item={item}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                      onPreview={handlePreview}
                    />
                  ))}
                </div>
                
                <div className="mt-6 flex justify-end">
                  <Link href={serviceFileHref({ id: group.serviceId, customerId: group.customerId })}>
                    <Button variant="outline" size="sm">Ir al espacio de trabajo del cliente</Button>
                  </Link>
                </div>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      ) : null}
      
      <EditDeliverableDialog
        key={editing?.id ?? "closed"}
        item={editing}
        onClose={() => setEditing(null)}
      />
      <DeleteDeliverableDialog item={deleting} onClose={() => setDeleting(null)} />

      {previewItem ? (
        <DriveViewerModal
          open={previewItem !== null}
          onOpenChange={(open) => !open && setPreviewItem(null)}
          title={previewItem.fileName}
          url={previewItem.fileUrl}
          type="file"
        />
      ) : null}
    </div>
  );
}
