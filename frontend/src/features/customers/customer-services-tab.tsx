"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, CheckCircle2, Plus, Send, AlertTriangle, ExternalLink } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { ServiceStatusBadge } from "@/components/status-badge";
import { TableSkeleton } from "@/components/table-skeleton";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { alertKeys } from "@/features/alerts/services/alerts.api";
import { useAuth } from "@/features/auth/auth-provider";
import { actionPermission } from "@/features/services/ownership";
import { ServiceTaker } from "@/features/services/service-taker";
import { CreateDeliverableDialog } from "@/features/deliverables/create-deliverable-dialog";
import { deliverableKeys } from "@/features/deliverables/services/deliverables.api";
import { validateDriveFolderUrl } from "@/features/dispatches/dispatch-form";
import { dispatchKeys, createDispatch } from "@/features/dispatches/services/dispatches.api";
import { DispatchSuccessDialog, type DispatchSuccessInfo } from "@/features/dispatches/dispatch-success-dialog";
import { DrivePickerButton, DriveShareNotice } from "@/features/google/drive-picker-button";
import {
  listDeliverables,
  listServices,
  serviceKeys,
  updateServiceStatus,
} from "@/features/services/services/services.api";
import { errorMessage } from "@/lib/api";
import type { ContractedService, CreateDispatchRequest } from "@/lib/types";

function formatDate(value: string): string {
  if (!value) return "—";
  const dateStr = value.includes("T") ? value : `${value}T00:00:00`;
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(dateStr));
}

// Visual mark of the service the user was sent to ("Tomar" / "Mis acciones" / the bell).
const HIGHLIGHT_CLASS = "ring-2 ring-ring ring-inset";

import { CreateServiceDialog } from "@/features/services/create-service-dialog";

export function CustomerServicesTab({
  customerId,
  recipientEmail,
  highlightServiceId = null,
  customerDriveFolderUrl,
  customerDriveFolderId,
  customerName,
  customerPhone,
}: {
  customerId: number;
  recipientEmail: string | null;
  highlightServiceId?: number | null;
  customerDriveFolderUrl?: string | null;
  customerDriveFolderId?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
}) {
  const queryClient = useQueryClient();
  const [dispatchService, setDispatchService] = useState<ContractedService | null>(null);
  const [deliverableService, setDeliverableService] = useState<ContractedService | null>(null);
  const [detailsService, setDetailsService] = useState<ContractedService | null>(null);
  const [dispatchSuccessInfo, setDispatchSuccessInfo] = useState<DispatchSuccessInfo | null>(null);

  const servicesQuery = useQuery({
    queryKey: serviceKeys.list({ customerId, size: 100 }),
    queryFn: () => listServices({ customerId, size: 100 }),
  });

  const markReadyMutation = useMutation({
    mutationFn: (serviceId: number) => updateServiceStatus(serviceId, "READY_FOR_DELIVERY"),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: serviceKeys.all }),
        queryClient.invalidateQueries({ queryKey: alertKeys.all }),
      ]);
    },
  });

  const rows = servicesQuery.data?.content ?? [];

  // Bring the highlighted service into view once, when the list is first available. The list
  // exists twice in the DOM (cards on mobile, table on desktop): scroll to the visible one.
  const scrolledRef = useRef(false);
  const hasRows = rows.length > 0;
  useEffect(() => {
    if (highlightServiceId === null || !hasRows || scrolledRef.current) return;
    const target = [
      ...document.querySelectorAll<HTMLElement>(`[data-service-id="${highlightServiceId}"]`),
    ].find((element) => element.offsetParent !== null);
    if (target) {
      scrolledRef.current = true;
      target.scrollIntoView({ block: "center" });
    }
  }, [highlightServiceId, hasRows]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">Gestión de proyectos y requerimientos</p>
        <CreateServiceDialog customerId={customerId} />
      </div>
      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {servicesQuery.isPending ? <TableSkeleton /> : null}
        {servicesQuery.isError ? (
          <p className="px-6 py-10 text-center text-sm text-destructive">

          No se pudieron cargar los servicios.
        </p>
      ) : null}
      {!servicesQuery.isPending && !servicesQuery.isError && rows.length === 0 ? (
        <EmptyState icon={Briefcase} title="Aún no hay servicios para este cliente" />
      ) : null}
      {!servicesQuery.isPending && !servicesQuery.isError && rows.length > 0 ? (
        <>
          <div className="space-y-3 p-3 md:hidden">
            {rows.map((row) => (
              <article
                key={row.id}
                data-service-id={row.id}
                role="button"
                tabIndex={0}
                onClick={() => setDetailsService(row)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setDetailsService(row);
                  }
                }}
                className={`space-y-3 rounded-xl border border-border bg-background p-3 cursor-pointer transition-colors hover:bg-muted ${row.id === highlightServiceId ? HIGHLIGHT_CLASS : ""}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-medium">{row.serviceName}</p>
                    <p className="text-xs text-muted-foreground">{row.code}</p>
                  </div>
                  <ServiceStatusBadge status={row.status} />
                </div>
                <p className="text-xs text-muted-foreground">
                  Promesa {formatDate(row.promisedDate)}
                </p>
                <div onClick={(e) => e.stopPropagation()}>
                  <ServiceTaker service={row} />
                </div>
                <div onClick={(e) => e.stopPropagation()}>
                  <ServiceAction
                    service={row}
                    pending={markReadyMutation.isPending}
                    onMarkReady={() => markReadyMutation.mutate(row.id)}
                    onDispatch={() => setDispatchService(row)}
                    onAddDeliverable={() => setDeliverableService(row)}
                  />
                </div>
              </article>
            ))}
          </div>

          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[120px] whitespace-nowrap">Código</TableHead>
                  <TableHead className="min-w-[180px] max-w-[280px]">Servicio</TableHead>
                  <TableHead className="w-[110px] whitespace-nowrap">Promesa</TableHead>
                  <TableHead className="w-[110px] whitespace-nowrap">Estado</TableHead>
                  <TableHead className="w-[160px] whitespace-nowrap">Responsable</TableHead>
                  <TableHead className="w-[300px] min-w-[280px] whitespace-nowrap">Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow
                    key={row.id}
                    data-service-id={row.id}
                    className={`cursor-pointer transition-colors hover:bg-muted ${row.id === highlightServiceId ? HIGHLIGHT_CLASS : ""}`}
                    onClick={() => setDetailsService(row)}
                  >
                    <TableCell className="whitespace-nowrap font-mono text-xs text-muted-foreground">
                      {row.code}
                    </TableCell>
                    <TableCell className="max-w-[280px] truncate font-medium text-xs" title={row.serviceName}>
                      {row.serviceName}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-xs">
                      {formatDate(row.promisedDate)}
                    </TableCell>
                    <TableCell>
                      <ServiceStatusBadge status={row.status} />
                    </TableCell>
                    <TableCell className="whitespace-normal" onClick={(e) => e.stopPropagation()}>
                      <ServiceTaker service={row} />
                    </TableCell>
                    <TableCell className="whitespace-nowrap w-[300px] min-w-[280px]" onClick={(e) => e.stopPropagation()}>
                      <ServiceAction
                        service={row}
                        pending={markReadyMutation.isPending}
                        onMarkReady={() => markReadyMutation.mutate(row.id)}
                        onDispatch={() => setDispatchService(row)}
                        onAddDeliverable={() => setDeliverableService(row)}
                      />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </>
      ) : null}

      {markReadyMutation.isError ? (
        <p className="px-6 py-3 text-sm text-destructive" role="alert">
          {errorMessage(markReadyMutation.error, "No se pudo actualizar el servicio.")}
        </p>
      ) : null}

      <DispatchDialog
        key={dispatchService?.id ?? "closed"}
        service={dispatchService}
        defaultEmail={recipientEmail ?? ""}
        defaultDriveFolderUrl={customerDriveFolderUrl ?? undefined}
        customerDriveFolderId={customerDriveFolderId ?? undefined}
        customerName={customerName ?? undefined}
        customerPhone={customerPhone ?? undefined}
        onClose={() => setDispatchService(null)}
        onAddDeliverable={(svc) => setDeliverableService(svc)}
        onDispatchSuccess={(info) => {
          setDispatchService(null);
          setDispatchSuccessInfo(info);
        }}
      />
      <DispatchSuccessDialog
        info={dispatchSuccessInfo}
        onClose={() => setDispatchSuccessInfo(null)}
      />
      <CreateDeliverableDialog
        key={`deliverable-${deliverableService?.id ?? "closed"}`}
        initialServiceId={deliverableService?.id}
        initialCustomerId={customerId}
        open={deliverableService !== null}
        onOpenChange={(v) => !v && setDeliverableService(null)}
        onSuccess={() => {
          const serviceToDispatch = deliverableService;
          setDeliverableService(null);
          if (serviceToDispatch) {
            setDispatchService(serviceToDispatch);
          }
        }}
      />

      {/* DETALLES DEL SERVICIO */}
      <Dialog open={detailsService !== null} onOpenChange={(v) => !v && setDetailsService(null)}>
        {detailsService && (
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Detalle del servicio</DialogTitle>
              <DialogDescription>
                Información general y responsable.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Código</p>
                  <p className="text-sm font-medium mt-1">{detailsService.code}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Estado</p>
                  <div className="mt-1"><ServiceStatusBadge status={detailsService.status} /></div>
                </div>
              </div>
              <div>
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Nombre del servicio</p>
                <p className="text-sm mt-1">{detailsService.serviceName}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Contrato</p>
                  <p className="text-sm mt-1">{formatDate(detailsService.contractDate)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium">Promesa</p>
                  <p className="text-sm mt-1">{formatDate(detailsService.promisedDate)}</p>
                </div>
              </div>
              
              <div className="rounded-xl border border-border bg-muted/50 p-4">
                <p className="text-xs text-muted-foreground uppercase tracking-wide font-medium mb-3">Responsable de ejecución</p>
                <ServiceTaker service={detailsService} />
                <p className="mt-2 text-xs text-muted-foreground">
                  Solo puede haber un responsable por servicio, y solo él (o un admin) puede marcarlo listo o despacharlo.
                </p>
              </div>
            </div>
          </DialogContent>
        )}
      </Dialog>
    </div>
    </div>
  );
}

export function ServiceAction({
  service,
  pending,
  onMarkReady,
  onDispatch,
  onAddDeliverable,
}: {
  service: ContractedService;
  pending: boolean;
  onMarkReady: () => void;
  onDispatch: () => void;
  onAddDeliverable: () => void;
}) {
  const { user } = useAuth();
  const canAddDeliverable =
    service.status === "IN_PROGRESS" || service.status === "READY_FOR_DELIVERY";

  if (!canAddDeliverable) {
    return <span className="text-xs text-muted-foreground">—</span>;
  }

  // Marking ready, dispatching and adding a deliverable belong to the owner (or an admin).
  const permission = actionPermission(service, user);

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 flex-nowrap">
        {service.status === "IN_PROGRESS" ? (
          <Button
            type="button"
            size="sm"
            className="h-8 px-2.5 text-xs gap-1.5 whitespace-nowrap bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs cursor-pointer"
            disabled={pending || !permission.allowed}
            onClick={onMarkReady}
            title="Marcar listo para entrega"
          >
            <CheckCircle2 className="size-3.5" />
            <span>Marcar listo</span>
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            className="h-8 px-3 text-xs gap-1.5 whitespace-nowrap bg-amber-600 text-white hover:bg-amber-700 shadow-xs cursor-pointer"
            disabled={!permission.allowed}
            onClick={onDispatch}
            title="Despachar expediente al cliente"
          >
            <Send className="size-3.5" />
            <span>Despachar</span>
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          className="h-8 px-2.5 text-xs gap-1.5 whitespace-nowrap hover:bg-muted cursor-pointer"
          disabled={!permission.allowed}
          onClick={onAddDeliverable}
          title="Agregar archivo o plano a este servicio"
        >
          <Plus className="size-3.5" />
          <span>Agregar entregable</span>
        </Button>
      </div>
      {!permission.allowed ? (
        <p className="text-[10px] text-muted-foreground truncate max-w-[280px]">{permission.reason}</p>
      ) : null}
    </div>
  );
}

export function DispatchDialog({
  service,
  defaultEmail,
  defaultDriveFolderUrl,
  customerDriveFolderId,
  customerName,
  customerPhone,
  onClose,
  onAddDeliverable,
  onDispatchSuccess,
}: {
  service: ContractedService | null;
  defaultEmail: string;
  defaultDriveFolderUrl?: string | null;
  customerDriveFolderId?: string | null;
  customerName?: string | null;
  customerPhone?: string | null;
  onClose: () => void;
  onAddDeliverable?: (service: ContractedService) => void;
  onDispatchSuccess?: (info: DispatchSuccessInfo) => void;
}) {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState(defaultEmail);
  const [selected, setSelected] = useState<number[]>([]);
  const [driveFolderUrl, setDriveFolderUrl] = useState(defaultDriveFolderUrl ?? "");
  const [showFolderError, setShowFolderError] = useState(false);
  const isSaneamientoService = service?.serviceName.toLowerCase().includes("saneamiento") ?? false;
  const initialSender = isSaneamientoService ? "saneamiento@ainnovaq.com" : "proyectos@ainnovaq.com";
  const [senderEmail, setSenderEmail] = useState(initialSender);
  const [deadlineDays, setDeadlineDays] = useState("");

  const open = service !== null;
  const folderError = validateDriveFolderUrl(driveFolderUrl);

  const deliverablesQuery = useQuery({
    queryKey: serviceKeys.deliverables(service?.id ?? 0),
    queryFn: () => listDeliverables(service!.id),
    enabled: open,
  });

  const dispatchMutation = useMutation({
    mutationFn: (body: CreateDispatchRequest) => createDispatch(service!.id, body),
    onSuccess: async (createdDispatch) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: serviceKeys.all }),
        queryClient.invalidateQueries({ queryKey: dispatchKeys.all }),
        queryClient.invalidateQueries({ queryKey: alertKeys.all }),
        queryClient.invalidateQueries({ queryKey: deliverableKeys.all }),
      ]);
      if (onDispatchSuccess && service) {
        onDispatchSuccess({
          dispatch: createdDispatch,
          service,
          recipientEmail: email.trim(),
          senderEmail,
          customerName,
          customerPhone,
        });
      } else {
        onClose();
      }
    },
  });

  const deliverables = deliverablesQuery.data ?? [];

  // Seleccionar automáticamente todos los entregables por defecto al cargar los datos
  useEffect(() => {
    if (deliverablesQuery.data && deliverablesQuery.data.length > 0) {
      setSelected(deliverablesQuery.data.map((item) => item.id));
    }
  }, [deliverablesQuery.data]);

  function handleOpenChange(next: boolean) {
    if (!next) {
      setSelected([]);
      setEmail(defaultEmail);
      setDriveFolderUrl(defaultDriveFolderUrl ?? "");
      setShowFolderError(false);
      setSenderEmail(initialSender);
      setDeadlineDays("");
      dispatchMutation.reset();
      onClose();
    }
  }

  function toggleDeliverable(id: number, checked: boolean) {
    setSelected((current) =>
      checked ? [...current, id] : current.filter((item) => item !== id)
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Despachar servicio</DialogTitle>
          <DialogDescription>
            {service
              ? `${service.code} — elige entregables y el correo destinatario.`
              : "Elige entregables y el correo destinatario."}
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-3"
          onSubmit={(event) => {
            event.preventDefault();
            setShowFolderError(true);
            if (folderError) {
              return;
            }
            const folderUrl = driveFolderUrl.trim();
            const isSaneamiento = senderEmail === "saneamiento@ainnovaq.com";
            const daysNum = isSaneamiento && deadlineDays ? parseInt(deadlineDays, 10) : undefined;
            dispatchMutation.mutate({
              recipientEmail: email.trim(),
              deliverableIds: selected,
              senderEmail: senderEmail,
              ...(folderUrl ? { driveFolderUrl: folderUrl } : {}),
              ...(daysNum && !isNaN(daysNum) ? { responseDeadlineDays: daysNum } : {}),
            });
          }}
        >
          <div className="space-y-1.5">
            <Label className="text-xs font-medium">Canal de envío / Remitente institucional</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSenderEmail("proyectos@ainnovaq.com")}
                className={`rounded-lg border p-2 text-left text-xs transition-colors ${
                  senderEmail === "proyectos@ainnovaq.com"
                    ? "border-primary bg-primary/10 text-primary font-semibold"
                    : "border-border hover:bg-muted text-muted-foreground"
                }`}
              >
                <div className="font-medium text-xs">Proyectos / Arquitectura</div>
                <div className="text-[10px] text-muted-foreground truncate">proyectos@ainnovaq.com</div>
              </button>
              <button
                type="button"
                onClick={() => setSenderEmail("saneamiento@ainnovaq.com")}
                className={`rounded-lg border p-2 text-left text-xs transition-colors ${
                  senderEmail === "saneamiento@ainnovaq.com"
                    ? "border-primary bg-primary/10 text-primary font-semibold"
                    : "border-border hover:bg-muted text-muted-foreground"
                }`}
              >
                <div className="font-medium text-xs">Saneamiento Legal</div>
                <div className="text-[10px] text-muted-foreground truncate">saneamiento@ainnovaq.com</div>
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="recipientEmail" className="text-xs font-medium">Correo destinatario del cliente</Label>
            <Input
              id="recipientEmail"
              type="email"
              placeholder="cliente@ejemplo.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="text-xs h-9"
            />
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              <span className="text-[10px] text-muted-foreground">Autocompletar:</span>
              {["@gmail.com", "@outlook.com", "@hotmail.com", "@yahoo.com"].map((dom) => (
                <button
                  key={dom}
                  type="button"
                  onClick={() => {
                    setEmail((curr) => {
                      const atIdx = curr.indexOf("@");
                      const base = atIdx >= 0 ? curr.slice(0, atIdx) : curr;
                      return base.trim() + dom;
                    });
                  }}
                  className="rounded px-1.5 py-0.5 text-[10px] font-medium bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground transition-colors border border-border/60"
                >
                  {dom}
                </button>
              ))}
            </div>
          </div>

          {senderEmail === "saneamiento@ainnovaq.com" ? (
            <div className="space-y-1.5 rounded-lg border border-amber-200/70 bg-amber-50/50 p-2.5 dark:border-amber-900/50 dark:bg-amber-950/30">
              <div className="flex items-center justify-between">
                <Label htmlFor="deadlineDays" className="text-xs font-semibold text-amber-950 dark:text-amber-200">
                  Plazo de respuesta externa SUNARP / Municipio
                </Label>
                <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">Opcional</span>
              </div>
              <Input
                id="deadlineDays"
                type="number"
                min="1"
                placeholder="Ej. 15 (días hábiles para que responda la entidad)"
                value={deadlineDays}
                onChange={(e) => setDeadlineDays(e.target.value)}
                className="text-xs h-8 bg-background"
              />
              <p className="text-[10px] text-muted-foreground">
                Exclusivo para trámites de Saneamiento Legal con plazo de ley (SUNARP, Municipalidad). Genera alerta en el Dashboard cuando esté por vencer.
              </p>
            </div>
          ) : null}

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">
                Entregables {deliverables.length > 0 ? `(${selected.length}/${deliverables.length})` : ""}
              </p>
              {deliverables.length > 0 ? (
                <button
                  type="button"
                  onClick={() => {
                    if (selected.length === deliverables.length) {
                      setSelected([]);
                    } else {
                      setSelected(deliverables.map((item) => item.id));
                    }
                  }}
                  className="text-xs text-primary hover:underline font-semibold"
                >
                  {selected.length === deliverables.length ? "Deseleccionar todos" : "Seleccionar todos"}
                </button>
              ) : null}
            </div>
            {deliverablesQuery.isPending ? (
              <TableSkeleton rows={3} />
            ) : null}
            {deliverablesQuery.isError ? (
              <p className="text-sm text-destructive">
                No se pudieron cargar los entregables.
              </p>
            ) : null}
            {!deliverablesQuery.isPending &&
            !deliverablesQuery.isError &&
            deliverables.length === 0 ? (
              <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/70 dark:border-amber-900/60 dark:bg-amber-950/30 p-3.5 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="size-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-amber-950 dark:text-amber-200">
                      Este servicio no tiene entregables registrados
                    </p>
                    <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 mt-0.5">
                      Para despachar al cliente, debes registrar primero los planos o documentos del expediente.
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {onAddDeliverable && service ? (
                    <Button
                      type="button"
                      size="sm"
                      className="h-7 text-xs gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs cursor-pointer"
                      onClick={() => {
                        onClose();
                        onAddDeliverable(service);
                      }}
                    >
                      <Plus className="size-3.5" />
                      <span>Agregar entregable</span>
                    </Button>
                  ) : null}

                  {service ? (
                    <Link
                      href={`/clientes/${service.customerId}?tab=servicios&service=${service.id}`}
                      onClick={onClose}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      <span>Ir al expediente del servicio</span>
                      <ExternalLink className="size-3" />
                    </Link>
                  ) : null}
                </div>
              </div>
            ) : null}
            {!deliverablesQuery.isPending && deliverables.length > 0 ? (
              <ul className="space-y-2 max-h-48 overflow-y-auto pr-1">
                {deliverables.map((item) => (
                  <li key={item.id}>
                    <label className="flex cursor-pointer items-center gap-2 text-sm rounded-md p-1 hover:bg-muted/50 transition-colors">
                      <Checkbox
                        checked={selected.includes(item.id)}
                        onCheckedChange={(value) =>
                          toggleDeliverable(item.id, value === true)
                        }
                      />
                      <span className="truncate">{item.fileName}</span>
                    </label>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <div className="space-y-2">
            <Label htmlFor="driveFolderUrl">Carpeta de Drive (opcional)</Label>
            <DrivePickerButton
              mode="folder"
              label="Elegir carpeta de Drive"
              initialFolderId={customerDriveFolderId}
              initialFolderName={customerName}
              onPick={(item) => setDriveFolderUrl(item.url)}
            />
            <Input
              id="driveFolderUrl"
              inputMode="url"
              placeholder="https://drive.google.com/drive/folders/..."
              value={driveFolderUrl}
              aria-invalid={showFolderError && folderError !== undefined}
              onChange={(event) => setDriveFolderUrl(event.target.value)}
            />
            {showFolderError && folderError ? (
              <p className="text-xs text-destructive" role="alert">
                {folderError}
              </p>
            ) : null}
            <DriveShareNotice kind="folder" />
            <p className="text-xs text-muted-foreground">
              Sin carpeta, el correo se envía sin el enlace de acceso.
            </p>
          </div>
          {dispatchMutation.isError ? (
            <p className="text-sm text-destructive" role="alert">
              {errorMessage(dispatchMutation.error, "No se pudo despachar.")}
            </p>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => handleOpenChange(false)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={
                dispatchMutation.isPending || selected.length === 0 || !email.trim()
              }
            >
              {dispatchMutation.isPending ? "Enviando..." : "Despachar"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
