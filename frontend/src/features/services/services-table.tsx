"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Briefcase,
  Building2,
  ClipboardList,
  HardHat,
  Search,
  FolderOpen,
  ExternalLink,
  AlertTriangle,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { EmptyState } from "@/components/empty-state";
import { FilterChip } from "@/components/filter-chip";
import { ServiceStatusBadge, serviceStatusLabel } from "@/components/status-badge";
import { TableSkeleton } from "@/components/table-skeleton";
import type { ContractedService, ServiceStatus } from "@/lib/types";
import { alertKeys } from "@/features/alerts/services/alerts.api";
import { customerKeys, listCustomers } from "@/features/customers/services/customers.api";
import { ServiceAction, DispatchDialog } from "@/features/customers/customer-services-tab";
import { DispatchSuccessDialog, type DispatchSuccessInfo } from "@/features/dispatches/dispatch-success-dialog";
import { CreateDeliverableDialog } from "@/features/deliverables/create-deliverable-dialog";
import { serviceFileHref } from "@/features/services/ownership";
import { ServiceTaker } from "@/features/services/service-taker";
import { listServices, serviceKeys, updateServiceStatus } from "@/features/services/services/services.api";
import { todayInLima } from "@/features/alerts/alert-format";
import { errorMessage } from "@/lib/api";

function formatDate(value: string): string {
  if (!value) return "—";
  const dateStr = value.includes("T") ? value : `${value}T00:00:00`;
  return new Intl.DateTimeFormat("es-PE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(dateStr));
}

function detectArea(serviceName: string): "ARQUITECTURA" | "SANEAMIENTO" | "CONSTRUCCION" | "OTRO" {
  const s = serviceName.toLowerCase();
  if (s.includes("[arquitectura]") || s.includes("arquitectura")) return "ARQUITECTURA";
  if (s.includes("[construcción]") || s.includes("[construccion]") || s.includes("construcción") || s.includes("construccion")) return "CONSTRUCCION";
  if (s.includes("[saneamiento]") || s.includes("saneamiento")) return "SANEAMIENTO";
  return "OTRO";
}

export function ServicesTable({ status: initialStatus }: { status?: ServiceStatus }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [detailsService, setDetailsService] = useState<ContractedService | null>(null);
  const [search, setSearch] = useState("");
  const [selectedArea, setSelectedArea] = useState<"ALL" | "ARQUITECTURA" | "SANEAMIENTO" | "CONSTRUCCION">("ALL");
  const [selectedStatus, setSelectedStatus] = useState<string>(initialStatus ?? "ALL");

  const [dispatchService, setDispatchService] = useState<ContractedService | null>(null);
  const [deliverableService, setDeliverableService] = useState<ContractedService | null>(null);
  const [dispatchSuccessInfo, setDispatchSuccessInfo] = useState<DispatchSuccessInfo | null>(null);

  const today = todayInLima();

  const markReadyMutation = useMutation({
    mutationFn: (serviceId: number) => updateServiceStatus(serviceId, "READY_FOR_DELIVERY"),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: serviceKeys.all }),
        queryClient.invalidateQueries({ queryKey: alertKeys.all }),
      ]);
    },
  });

  const servicesQuery = useQuery({
    queryKey: serviceKeys.list({ size: 100 }),
    queryFn: () => listServices({ size: 100 }),
  });

  const customersQuery = useQuery({
    queryKey: customerKeys.list({ size: 100 }),
    queryFn: () => listCustomers({ size: 100 }),
  });

  const isPending = servicesQuery.isPending || customersQuery.isPending;
  const isError = servicesQuery.isError || customersQuery.isError;

  const nameById = useMemo(
    () => new Map((customersQuery.data?.content ?? []).map((c) => [c.id, c.legalName])),
    [customersQuery.data?.content]
  );

  const rawRows = servicesQuery.data?.content ?? [];

  // Recuento por área de proyecto
  const areaCounts = useMemo(() => {
    const counts = { ALL: rawRows.length, ARQUITECTURA: 0, SANEAMIENTO: 0, CONSTRUCCION: 0 };
    for (const r of rawRows) {
      const a = detectArea(r.serviceName);
      if (a === "ARQUITECTURA") counts.ARQUITECTURA++;
      else if (a === "SANEAMIENTO") counts.SANEAMIENTO++;
      else if (a === "CONSTRUCCION") counts.CONSTRUCCION++;
    }
    return counts;
  }, [rawRows]);

  // Recuento por estado y urgencia
  const stateCounts = useMemo(() => {
    const counts = {
      ALL: rawRows.length,
      IN_PROGRESS: 0,
      URGENT: 0,
      READY_FOR_DELIVERY: 0,
      DELIVERED: 0,
      CANCELLED: 0,
    };
    for (const r of rawRows) {
      if (r.status === "IN_PROGRESS") {
        counts.IN_PROGRESS++;
        if (r.promisedDate <= today) counts.URGENT++;
      } else if (r.status === "READY_FOR_DELIVERY") {
        counts.READY_FOR_DELIVERY++;
      } else if (r.status === "DELIVERED") {
        counts.DELIVERED++;
      } else if (r.status === "CANCELLED") {
        counts.CANCELLED++;
      }
    }
    return counts;
  }, [rawRows, today]);

  // Filas filtradas por área, estado y texto de búsqueda
  const rows = useMemo(() => {
    return rawRows.filter((row) => {
      // Filtro por Área
      if (selectedArea !== "ALL") {
        const a = detectArea(row.serviceName);
        if (a !== selectedArea) return false;
      }
      // Filtro por Estado / Urgencia
      if (selectedStatus === "URGENT") {
        if (row.status !== "IN_PROGRESS" || row.promisedDate > today) return false;
      } else if (selectedStatus !== "ALL") {
        if (row.status !== selectedStatus) return false;
      }
      // Filtro por Búsqueda
      if (search.trim()) {
        const q = search.toLowerCase();
        const cName = nameById.get(row.customerId)?.toLowerCase() ?? "";
        if (
          !row.code.toLowerCase().includes(q) &&
          !row.serviceName.toLowerCase().includes(q) &&
          !cName.includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [rawRows, selectedArea, selectedStatus, search, today, nameById]);

  return (
    <>
      <div className="space-y-3 mb-4">
        {/* Pestañas de Área de Negocio (Centro Operativo) */}
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-muted/30 rounded-xl border border-border w-fit">
          <button
            type="button"
            onClick={() => setSelectedArea("ALL")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              selectedArea === "ALL"
                ? "bg-background text-foreground shadow-xs border border-border/80"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <span>Todos los proyectos</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-muted font-bold">
              {areaCounts.ALL}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedArea("ARQUITECTURA")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              selectedArea === "ARQUITECTURA"
                ? "bg-background text-primary shadow-xs border border-primary/30"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Building2 className="size-3.5" />
            <span>Arquitectura</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
              {areaCounts.ARQUITECTURA}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedArea("SANEAMIENTO")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              selectedArea === "SANEAMIENTO"
                ? "bg-background text-primary shadow-xs border border-primary/30"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <ClipboardList className="size-3.5" />
            <span>Saneamiento</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
              {areaCounts.SANEAMIENTO}
            </span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedArea("CONSTRUCCION")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 ${
              selectedArea === "CONSTRUCCION"
                ? "bg-background text-primary shadow-xs border border-primary/30"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <HardHat className="size-3.5" />
            <span>Construcción</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-primary/10 text-primary font-bold">
              {areaCounts.CONSTRUCCION}
            </span>
          </button>
        </div>

        {/* Buscador y Píldoras de Estado */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[260px] max-w-md">
            <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por código, servicio o cliente..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setSelectedStatus("ALL")}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                selectedStatus === "ALL"
                  ? "bg-primary text-primary-foreground font-semibold shadow-xs"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted"
              }`}
            >
              Todos ({rawRows.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedStatus("IN_PROGRESS")}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                selectedStatus === "IN_PROGRESS"
                  ? "bg-blue-600 text-white font-semibold shadow-xs"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted"
              }`}
            >
              En proceso ({stateCounts.IN_PROGRESS})
            </button>
            {stateCounts.URGENT > 0 && (
              <button
                type="button"
                onClick={() => setSelectedStatus("URGENT")}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer flex items-center gap-1 ${
                  selectedStatus === "URGENT"
                    ? "bg-destructive text-destructive-foreground font-semibold shadow-xs"
                    : "bg-destructive/10 text-destructive hover:bg-destructive/20 font-semibold"
                }`}
              >
                <AlertTriangle className="size-3" />
                Vencidos / Urgentes ({stateCounts.URGENT})
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedStatus("READY_FOR_DELIVERY")}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                selectedStatus === "READY_FOR_DELIVERY"
                  ? "bg-amber-600 text-white font-semibold shadow-xs"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted"
              }`}
            >
              Por despachar ({stateCounts.READY_FOR_DELIVERY})
            </button>
            <button
              type="button"
              onClick={() => setSelectedStatus("DELIVERED")}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                selectedStatus === "DELIVERED"
                  ? "bg-emerald-600 text-white font-semibold shadow-xs"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted"
              }`}
            >
              Entregados ({stateCounts.DELIVERED})
            </button>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {isPending ? <TableSkeleton /> : null}
        {isError ? (
          <p className="px-6 py-10 text-center text-sm text-destructive">
            No se pudieron cargar los servicios.
          </p>
        ) : null}
        {!isPending && !isError && rows.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title={
              search.trim()
                ? "No hay resultados para la búsqueda"
                : selectedStatus !== "ALL" || selectedArea !== "ALL"
                ? "No hay servicios que coincidan con los filtros seleccionados"
                : "Aún no hay servicios registrados"
            }
          />
        ) : null}
        {!isPending && !isError && rows.length > 0 ? (
          <>
            {/* VISTA MÓVIL (TARJETAS) */}
            <div className="space-y-3 p-3 md:hidden">
              {rows.map((row) => {
                const isOverdue = row.status === "IN_PROGRESS" && row.promisedDate <= today;
                return (
                  <article
                    key={row.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setDetailsService(row)}
                    className="cursor-pointer rounded-xl border border-border bg-background p-3.5 space-y-2 hover:border-primary/40 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-sm">{row.serviceName}</p>
                        <p className="text-xs font-mono text-primary mt-0.5">{row.code}</p>
                      </div>
                      <ServiceStatusBadge status={row.status} />
                    </div>

                    <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border/50">
                      <Link
                        href={serviceFileHref(row)}
                        onClick={(e) => e.stopPropagation()}
                        className="truncate font-medium text-foreground hover:text-primary flex items-center gap-1"
                        title="Ver expediente del cliente"
                      >
                        <span>{nameById.get(row.customerId) ?? `Cliente #${row.customerId}`}</span>
                        <ExternalLink className="size-3 text-muted-foreground shrink-0" />
                      </Link>

                      <div className="text-right shrink-0">
                        {isOverdue ? (
                          <span className="text-destructive font-semibold text-[11px] flex items-center gap-1">
                            <Clock className="size-3" />
                            {formatDate(row.promisedDate)} (Vencido)
                          </span>
                        ) : (
                          <span>Promesa: {formatDate(row.promisedDate)}</span>
                        )}
                      </div>
                    </div>

                    <div className="pt-1" onClick={(event) => event.stopPropagation()}>
                      <ServiceTaker service={row} />
                    </div>
                  </article>
                );
              })}
            </div>

            {/* VISTA ESCRITORIO (TABLA) */}
            <div className="hidden md:block">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Código</TableHead>
                    <TableHead>Servicio</TableHead>
                    <TableHead>Cliente (Expediente)</TableHead>
                    <TableHead>Promesa</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Responsable</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => {
                    const isOverdue = row.status === "IN_PROGRESS" && row.promisedDate <= today;
                    return (
                      <TableRow
                        key={row.id}
                        className="cursor-pointer hover:bg-muted/40 transition-colors"
                        onClick={() => setDetailsService(row)}
                      >
                        <TableCell className="whitespace-nowrap font-mono text-xs">
                          <Link
                            href={serviceFileHref(row)}
                            onClick={(event) => event.stopPropagation()}
                            className="text-primary hover:underline font-semibold"
                            title="Abrir expediente del cliente"
                          >
                            {row.code}
                          </Link>
                        </TableCell>
                        <TableCell className="max-w-[220px] truncate font-medium text-xs" title={row.serviceName}>
                          {row.serviceName}
                        </TableCell>
                        <TableCell className="max-w-[200px]" title={nameById.get(row.customerId) ?? ""}>
                          <Link
                            href={serviceFileHref(row)}
                            onClick={(event) => event.stopPropagation()}
                            className="font-medium text-xs text-foreground hover:text-primary hover:underline flex items-center gap-1.5 group cursor-pointer"
                            title={`Ir al expediente de ${nameById.get(row.customerId) ?? `Cliente #${row.customerId}`}`}
                          >
                            <span className="truncate">{nameById.get(row.customerId) ?? `Cliente #${row.customerId}`}</span>
                            <FolderOpen className="size-3 text-muted-foreground opacity-60 group-hover:text-primary group-hover:opacity-100 transition-all shrink-0" />
                          </Link>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-xs">
                          {isOverdue ? (
                            <div className="flex flex-col">
                              <span className="font-semibold text-destructive">
                                {formatDate(row.promisedDate)}
                              </span>
                              <span className="text-[10px] text-destructive/85 font-medium flex items-center gap-1">
                                <Clock className="size-2.5" /> Vencido
                              </span>
                            </div>
                          ) : (
                            formatDate(row.promisedDate)
                          )}
                        </TableCell>
                        <TableCell>
                          <ServiceStatusBadge status={row.status} />
                        </TableCell>
                        <TableCell
                          className="whitespace-normal"
                          onClick={(event) => event.stopPropagation()}
                        >
                          <ServiceTaker service={row} />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </>
        ) : null}
      </div>

      {/* DIÁLOGO DETALLE DEL SERVICIO CON SALTO DIRECTO AL EXPEDIENTE */}
      <Dialog
        open={detailsService !== null}
        onOpenChange={(v) => !v && setDetailsService(null)}
      >
        {detailsService && (
          <DialogContent className="sm:max-w-md">
            <DialogHeader className="pb-2 border-b border-border">
              <DialogTitle className="text-base">Detalle del servicio</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 p-3 rounded-xl bg-muted/40 border border-border">
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-semibold">Cliente / Expediente</p>
                  <p className="text-sm font-bold mt-1 text-foreground">
                    {customersQuery.data?.content.find((c) => c.id === detailsService.customerId)?.legalName ?? `Cliente #${detailsService.customerId}`}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {(() => {
                      const c = customersQuery.data?.content.find((cust) => cust.id === detailsService.customerId);
                      return c ? `${c.documentType} ${c.documentNumber}${c.district ? ` · 📍 ${c.district}` : ""}` : "";
                    })()}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Código</p>
                  <p className="text-sm font-mono font-semibold text-primary mt-0.5">{detailsService.code}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Estado</p>
                  <div className="mt-0.5"><ServiceStatusBadge status={detailsService.status} /></div>
                </div>
              </div>

              <div>
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Nombre del servicio</p>
                <p className="text-sm font-medium mt-0.5">{detailsService.serviceName}</p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Fecha contrato</p>
                  <p className="font-medium mt-0.5">{formatDate(detailsService.contractDate)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-medium">Fecha promesa</p>
                  <p className="font-medium mt-0.5">{formatDate(detailsService.promisedDate)}</p>
                </div>
              </div>

              {/* Botón prominente de salto al expediente completo */}
              <Link
                href={serviceFileHref(detailsService)}
                onClick={() => setDetailsService(null)}
                className="block w-full pt-1"
              >
                <Button className="w-full gap-2 shadow-xs cursor-pointer text-xs h-9">
                  <FolderOpen className="size-4" />
                  Abrir expediente completo y entregables
                </Button>
              </Link>

              <div className="rounded-xl border border-border bg-muted/40 p-3.5">
                <p className="text-[11px] text-muted-foreground uppercase tracking-wide font-semibold mb-2.5">Responsable de ejecución</p>
                <ServiceTaker service={detailsService} />
                <div className="mt-3 border-t border-border pt-3">
                  <ServiceAction
                    service={detailsService}
                    pending={markReadyMutation.isPending}
                    onMarkReady={() => markReadyMutation.mutate(detailsService.id)}
                    onDispatch={() => {
                      setDetailsService(null);
                      setDispatchService(detailsService);
                    }}
                    onAddDeliverable={() => {
                      setDetailsService(null);
                      setDeliverableService(detailsService);
                    }}
                  />
                </div>
              </div>

              {detailsService.status === "DELIVERED" ? (
                <div className="rounded-xl bg-green-500/10 border border-green-500/20 p-3 text-xs text-green-700 dark:text-green-400">
                  ✓ Este servicio ya fue formalmente entregado al cliente y el ciclo ha finalizado.
                </div>
              ) : detailsService.status === "CANCELLED" ? (
                <div className="rounded-xl bg-destructive/10 border border-destructive/20 p-3 text-xs text-destructive">
                  ⚠️ Este servicio fue cancelado.
                </div>
              ) : null}
            </div>
          </DialogContent>
        )}
      </Dialog>

      {markReadyMutation.isError ? (
        <p className="px-6 py-3 text-sm text-destructive" role="alert">
          {errorMessage(markReadyMutation.error, "No se pudo actualizar el servicio.")}
        </p>
      ) : null}

      <DispatchDialog
        key={dispatchService?.id ?? "closed"}
        service={dispatchService}
        defaultEmail={customersQuery.data?.content.find((c) => c.id === dispatchService?.customerId)?.primaryEmail ?? ""}
        defaultDriveFolderUrl={customersQuery.data?.content.find((c) => c.id === dispatchService?.customerId)?.driveFolderUrl}
        customerDriveFolderId={customersQuery.data?.content.find((c) => c.id === dispatchService?.customerId)?.driveFolderId}
        customerName={customersQuery.data?.content.find((c) => c.id === dispatchService?.customerId)?.legalName}
        customerPhone={
          customersQuery.data?.content.find((c) => c.id === dispatchService?.customerId)?.whatsapp ||
          customersQuery.data?.content.find((c) => c.id === dispatchService?.customerId)?.phone
        }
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
        initialCustomerId={deliverableService?.customerId}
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
    </>
  );
}
