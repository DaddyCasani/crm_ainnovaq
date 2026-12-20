"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  UserCheck,
  Plus,
  Briefcase,
  FilePlus,
  Folder,
  ExternalLink,
  Trash2,
  Layers,
  FileText,
  CheckCircle2,
  MapPin,
  Loader2,
  ArrowRight,
  HardDrive,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { customerKeys, listCustomers } from "@/features/customers/services/customers.api";
import { deliverableKeys } from "@/features/deliverables/services/deliverables.api";
import { useAuth } from "@/features/auth/auth-provider";
import { actionPermission } from "@/features/services/ownership";
import {
  createDeliverable,
  listDeliverables,
  listServices,
  serviceKeys,
  takeService,
} from "@/features/services/services/services.api";
import { DrivePickerButton, type DriveItem } from "@/features/google/drive-picker-button";
import type { Customer, ContractedService, DeliverableType } from "@/lib/types";

const SERVICES_PAGE_SIZE = 100;

export interface StagedDeliverable {
  id: string;
  fileName: string;
  fileUrl: string;
  type: DeliverableType;
}

import { detectDeliverableType } from "./deliverable-type-detector";
export { detectDeliverableType };

export function CreateDeliverableDialog({
  initialServiceId,
  initialCustomerId,
  trigger,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
  onSuccess,
}: {
  initialServiceId?: number;
  initialCustomerId?: number;
  trigger?: React.ReactNode;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  onSuccess?: (serviceId: number) => void;
} = {}) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [internalOpen, setInternalOpen] = useState(false);

  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : internalOpen;
  const setOpen = isControlled ? (controlledOnOpenChange ?? (() => {})) : setInternalOpen;

  const [selectedCustomerId, setSelectedCustomerId] = useState<number | null>(
    initialCustomerId ?? null
  );
  const [customerSearch, setCustomerSearch] = useState("");
  const [serviceId, setServiceId] = useState<number | "">(initialServiceId ?? "");
  const [stagedFiles, setStagedFiles] = useState<StagedDeliverable[]>([]);
  const [manualName, setManualName] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const [manualType, setManualType] = useState<DeliverableType>("CAD_PLAN");
  const [showManualAdd, setShowManualAdd] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitProgress, setSubmitProgress] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    if (initialCustomerId !== undefined) setSelectedCustomerId(initialCustomerId);
    if (initialServiceId !== undefined) setServiceId(initialServiceId);
  }, [initialCustomerId, initialServiceId]);

  const servicesQuery = useQuery({
    queryKey: serviceKeys.list({ size: SERVICES_PAGE_SIZE }),
    queryFn: () => listServices({ size: SERVICES_PAGE_SIZE }),
    enabled: open,
  });

  const customersQuery = useQuery({
    queryKey: customerKeys.list({ size: 100 }),
    queryFn: () => listCustomers({ size: 100 }),
    enabled: open,
  });

  const customersList = customersQuery.data?.content ?? [];
  const nameById = useMemo(
    () => new Map(customersList.map((c) => [c.id, c.legalName])),
    [customersList]
  );

  const candidates = useMemo(
    () =>
      (servicesQuery.data?.content ?? []).filter(
        (service) => service.status === "IN_PROGRESS" || service.status === "READY_FOR_DELIVERY"
      ),
    [servicesQuery.data]
  );

  // Clientes que tienen al menos un servicio activo en proceso
  const activeCustomersWithServices = useMemo(() => {
    const customerIdsWithServices = new Set(candidates.map((s) => s.customerId));
    return customersList.filter((c) => customerIdsWithServices.has(c.id));
  }, [customersList, candidates]);

  // Clientes filtrados por la búsqueda
  const matchingCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return [];
    return customersList
      .filter((c) => {
        const matchName = c.legalName.toLowerCase().includes(q);
        const matchDoc = (c.documentNumber ?? "").toLowerCase().includes(q);
        const matchDistrict = (c.district ?? "").toLowerCase().includes(q);
        return matchName || matchDoc || matchDistrict;
      })
      .slice(0, 10);
  }, [customersList, customerSearch]);

  const effectiveCustomerId = selectedCustomerId || initialCustomerId || null;
  const selectedCustomer = useMemo(() => {
    if (!effectiveCustomerId) return null;
    return customersList.find((c) => c.id === effectiveCustomerId) ?? null;
  }, [customersList, effectiveCustomerId]);

  const clientServices = useMemo(() => {
    if (!effectiveCustomerId) return [];
    return candidates.filter((s) => s.customerId === effectiveCustomerId);
  }, [candidates, effectiveCustomerId]);

  const selectedService = candidates.find((s) => s.id === serviceId) ?? null;
  const permission = selectedService ? actionPermission(selectedService, user) : null;
  const isUnassigned = Boolean(selectedService && selectedService.takenByUserId === null);
  const isTakenByOther = Boolean(
    selectedService &&
      selectedService.takenByUserId !== null &&
      permission &&
      !permission.allowed &&
      user?.role !== "ADMIN"
  );

  const driveTargetUrl =
    selectedCustomer?.driveFolderUrl ||
    (selectedCustomer?.driveFolderId
      ? `https://drive.google.com/drive/folders/${selectedCustomer.driveFolderId}`
      : "https://drive.google.com");

  // Consulta de entregables existentes en el servicio seleccionado
  const existingDeliverablesQuery = useQuery({
    queryKey: serviceKeys.deliverables(typeof serviceId === "number" ? serviceId : 0),
    queryFn: () => listDeliverables(serviceId as number),
    enabled: typeof serviceId === "number" && open,
  });
  const existingDeliverables = existingDeliverablesQuery.data ?? [];

  // Paso actual (1: Cliente, 2: Servicio, 3: Archivos)
  const isPreselected = Boolean(initialServiceId && initialCustomerId);
  const currentStep = !selectedCustomer ? 1 : !selectedService ? 2 : 3;

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      if (!initialServiceId) setServiceId("");
      if (!initialCustomerId) setSelectedCustomerId(null);
      setCustomerSearch("");
      setStagedFiles([]);
      setManualName("");
      setManualUrl("");
      setShowManualAdd(false);
      setSubmitError(null);
      setSubmitProgress("");
      setIsSubmitting(false);
    }
  }

  function handleSelectCustomer(customerId: number) {
    setSelectedCustomerId(customerId);
    setCustomerSearch("");
    const svcs = candidates.filter((s) => s.customerId === customerId);
    if (svcs.length === 1) {
      setServiceId(svcs[0].id);
    } else {
      setServiceId("");
    }
  }

  function handlePickMultipleDrive(items: DriveItem[]) {
    const newItems: StagedDeliverable[] = items.map((item) => ({
      id: item.id,
      fileName: item.name,
      fileUrl: item.url,
      type: detectDeliverableType(item.name),
    }));

    setStagedFiles((prev) => {
      const existingUrls = new Set(prev.map((f) => f.fileUrl));
      const filtered = newItems.filter((item) => !existingUrls.has(item.fileUrl));
      return [...prev, ...filtered];
    });
  }

  function handleAddManualFile(e: React.FormEvent) {
    e.preventDefault();
    if (!manualName.trim() || !manualUrl.trim()) return;

    setStagedFiles((prev) => [
      ...prev,
      {
        id: `manual-${Date.now()}`,
        fileName: manualName.trim(),
        fileUrl: manualUrl.trim(),
        type: manualType,
      },
    ]);
    setManualName("");
    setManualUrl("");
    setShowManualAdd(false);
  }

  function handleRemoveStaged(id: string) {
    setStagedFiles((prev) => prev.filter((item) => item.id !== id));
  }

  function handleChangeStagedType(id: string, newType: DeliverableType) {
    setStagedFiles((prev) =>
      prev.map((item) => (item.id === id ? { ...item, type: newType } : item))
    );
  }

  async function handleSaveAll() {
    if (!selectedService || stagedFiles.length === 0) return;
    setIsSubmitting(true);
    setSubmitError(null);

    try {
      if (selectedService.takenByUserId === null) {
        setSubmitProgress("Asignando servicio a tu usuario...");
        await takeService(selectedService.id);
      }

      for (let i = 0; i < stagedFiles.length; i++) {
        const item = stagedFiles[i];
        setSubmitProgress(`Guardando (${i + 1}/${stagedFiles.length}): ${item.fileName}...`);
        await createDeliverable(selectedService.id, {
          type: item.type,
          fileName: item.fileName.trim(),
          fileUrl: item.fileUrl.trim(),
        });
      }

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: deliverableKeys.all }),
        queryClient.invalidateQueries({ queryKey: serviceKeys.deliverables(selectedService.id) }),
        queryClient.invalidateQueries({ queryKey: serviceKeys.all }),
      ]);

      const savedServiceId = selectedService.id;
      handleOpenChange(false);
      onSuccess?.(savedServiceId);
    } catch (err: any) {
      console.error("Error guardando entregables:", err);
      setSubmitError(err.message || "No se pudieron guardar algunos entregables.");
    } finally {
      setIsSubmitting(false);
      setSubmitProgress("");
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {trigger ? (
        <DialogTrigger asChild>{trigger}</DialogTrigger>
      ) : !isControlled ? (
        <DialogTrigger asChild>
          <Button type="button" className="gap-1.5 shadow-sm">
            <Plus className="size-4" />
            <span>Nuevo entregable</span>
          </Button>
        </DialogTrigger>
      ) : null}

      <DialogContent className="sm:max-w-3xl w-[95vw] max-h-[90vh] flex flex-col p-0 overflow-hidden rounded-2xl shadow-2xl border border-border">
        {/* HEADER CON ASISTENTE VISUAL */}
        <DialogHeader className="p-5 sm:p-6 pb-4 border-b border-border bg-muted/15 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="rounded-xl p-2.5 bg-primary/10 text-primary shrink-0">
                <FilePlus className="size-5" />
              </div>
              <div>
                <DialogTitle className="text-base sm:text-lg font-bold">
                  {isPreselected ? "Agregar Entregables al Expediente" : "Asistente de Entregables"}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  {isPreselected
                    ? "Selecciona múltiples archivos de Drive para vincularlos a este expediente."
                    : "Flujo guiado para vincular planos y documentos a los servicios en curso."}
                </DialogDescription>
              </div>
            </div>
          </div>

          {/* STEPPER PILLS */}
          {!isPreselected && (
            <div className="flex items-center justify-between pt-4 text-xs font-medium">
              <div
                className={`flex items-center gap-1.5 transition-colors ${
                  currentStep >= 1 ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <span
                  className={`flex size-5 items-center justify-center rounded-full text-[10px] font-bold ${
                    currentStep > 1
                      ? "bg-primary text-primary-foreground"
                      : currentStep === 1
                        ? "bg-primary/20 text-primary border border-primary/40"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {currentStep > 1 ? "✓" : "1"}
                </span>
                <span>Cliente</span>
              </div>
              <div className="h-0.5 flex-1 mx-2.5 bg-border relative">
                <div
                  className={`h-full bg-primary transition-all duration-300 ${
                    currentStep >= 2 ? "w-full" : "w-0"
                  }`}
                />
              </div>
              <div
                className={`flex items-center gap-1.5 transition-colors ${
                  currentStep >= 2 ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <span
                  className={`flex size-5 items-center justify-center rounded-full text-[10px] font-bold ${
                    currentStep > 2
                      ? "bg-primary text-primary-foreground"
                      : currentStep === 2
                        ? "bg-primary/20 text-primary border border-primary/40"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {currentStep > 2 ? "✓" : "2"}
                </span>
                <span>Servicio</span>
              </div>
              <div className="h-0.5 flex-1 mx-2.5 bg-border relative">
                <div
                  className={`h-full bg-primary transition-all duration-300 ${
                    currentStep >= 3 ? "w-full" : "w-0"
                  }`}
                />
              </div>
              <div
                className={`flex items-center gap-1.5 transition-colors ${
                  currentStep >= 3 ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <span
                  className={`flex size-5 items-center justify-center rounded-full text-[10px] font-bold ${
                    currentStep === 3
                      ? "bg-primary/20 text-primary border border-primary/40"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  3
                </span>
                <span>Archivos / Drive</span>
              </div>
            </div>
          )}
        </DialogHeader>

        {/* CONTENIDO SCROLLEABLE */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* PASO 1: SELECCIÓN DE CLIENTE */}
          {isPreselected ? (
            <div className="rounded-xl bg-muted/40 p-3 border border-border flex items-center justify-between">
              <div className="min-w-0 pr-2">
                <p className="text-xs font-semibold text-foreground truncate">
                  Expediente: {nameById.get(initialCustomerId!) ?? `Cliente #${initialCustomerId}`}
                </p>
                <p className="text-[11px] text-muted-foreground truncate">
                  {selectedService?.code ?? "Servicio"} — {selectedService?.serviceName}
                </p>
              </div>
              <Badge variant="outline" className="text-[11px] shrink-0 border-primary/20 text-primary">
                Preseleccionado
              </Badge>
            </div>
          ) : (
            <div className="space-y-3">
              {selectedCustomer ? (
                <div className="flex items-center justify-between p-3 rounded-xl border border-primary/30 bg-primary/5">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="size-9 rounded-xl bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                      {selectedCustomer.legalName.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <p className="text-xs font-bold text-foreground truncate">
                          {selectedCustomer.legalName}
                        </p>
                        {selectedCustomer.district && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] text-muted-foreground bg-background px-1.5 py-0.5 rounded border border-border">
                            <MapPin className="size-2.5 text-amber-500" />
                            {selectedCustomer.district}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {selectedCustomer.documentType}: {selectedCustomer.documentNumber}
                      </p>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs shrink-0"
                    onClick={() => {
                      setSelectedCustomerId(null);
                      setServiceId("");
                      setStagedFiles([]);
                    }}
                  >
                    Cambiar cliente
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground pointer-events-none" />
                    <Input
                      placeholder="Buscar cliente por nombre, empresa o DNI/RUC..."
                      value={customerSearch}
                      onChange={(e) => setCustomerSearch(e.target.value)}
                      className="pl-9 text-xs h-9 bg-muted/20"
                      autoFocus
                    />
                  </div>

                  {/* RESULTADOS DE BÚSQUEDA */}
                  {customerSearch.trim() ? (
                    <div className="space-y-1 max-h-56 overflow-y-auto rounded-xl border border-border p-1 bg-popover shadow-sm">
                      {matchingCustomers.length > 0 ? (
                        matchingCustomers.map((c) => (
                          <div
                            key={c.id}
                            className="px-3 py-2.5 rounded-lg hover:bg-muted cursor-pointer text-xs flex items-center justify-between transition-colors"
                            onClick={() => handleSelectCustomer(c.id)}
                          >
                            <div className="min-w-0 pr-2">
                              <p className="font-semibold text-foreground truncate">{c.legalName}</p>
                              <p className="text-[10px] text-muted-foreground">
                                {c.documentType}: {c.documentNumber}
                                {c.district ? ` • 📍 ${c.district}` : ""}
                              </p>
                            </div>
                            <ArrowRight className="size-3.5 text-muted-foreground shrink-0" />
                          </div>
                        ))
                      ) : (
                        <p className="text-xs text-muted-foreground p-3 text-center">
                          No se encontraron clientes con ese término.
                        </p>
                      )}
                    </div>
                  ) : (
                    /* CLIENTES CON PROYECTOS ACTIVOS (GRILLA RÁPIDA) */
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                          Clientes con proyectos en curso
                        </span>
                        <span className="text-[11px] font-mono">
                          {activeCustomersWithServices.length} disponibles
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
                        {activeCustomersWithServices.map((c) => {
                          const count = candidates.filter((s) => s.customerId === c.id).length;
                          return (
                            <div
                              key={c.id}
                              onClick={() => handleSelectCustomer(c.id)}
                              className="p-2.5 rounded-xl border border-border bg-card hover:border-primary/50 hover:bg-primary/5 cursor-pointer transition-all flex flex-col justify-between gap-2 shadow-xs group"
                            >
                              <div className="flex items-start gap-2.5">
                                <div className="size-8 rounded-lg bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                                  {c.legalName.slice(0, 2).toUpperCase()}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                                    {c.legalName}
                                  </p>
                                  <p className="text-[10px] text-muted-foreground font-mono">
                                    {c.documentType}: {c.documentNumber}
                                  </p>
                                </div>
                              </div>
                              <div className="flex items-center justify-between text-[10px] pt-1.5 border-t border-border/50 text-muted-foreground">
                                <span className="flex items-center gap-1 truncate">
                                  <MapPin className="size-3 text-amber-500 shrink-0" />
                                  <span className="truncate">{c.district || "Arequipa"}</span>
                                </span>
                                <Badge variant="secondary" className="text-[9px] py-0 px-1.5 h-4">
                                  {count} servicio(s)
                                </Badge>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* PASO 2: SELECCIÓN DE SERVICIO */}
          {!isPreselected && selectedCustomer && (
            <div className="space-y-2 pt-2 border-t border-border">
              <Label className="text-xs font-semibold">2. Servicio contratado</Label>
              {clientServices.length === 0 ? (
                <div className="p-4 rounded-xl border border-dashed border-border text-center space-y-1">
                  <p className="text-xs font-medium text-foreground">
                    Este cliente no tiene servicios en proceso actualmente.
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Crea un nuevo servicio primero desde la pestaña Servicios.
                  </p>
                </div>
              ) : clientServices.length === 1 ? (
                <div className="p-3 rounded-xl border border-primary/30 bg-primary/5 flex items-center gap-3 text-xs">
                  <Briefcase className="size-4 text-primary shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-foreground truncate">
                      {clientServices[0].code} — {clientServices[0].serviceName}
                    </p>
                    <p className="text-[10px] text-muted-foreground capitalize">
                      Estado: {clientServices[0].status.toLowerCase().replace(/_/g, " ")}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-[10px] text-primary border-primary/20">
                    Único activo
                  </Badge>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                  {clientServices.map((svc) => {
                    const isPicked = serviceId === svc.id;
                    return (
                      <div
                        key={svc.id}
                        onClick={() => setServiceId(svc.id)}
                        className={`p-3 rounded-xl border cursor-pointer text-xs flex flex-col justify-between gap-1.5 transition-all ${
                          isPicked
                            ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary/40 shadow-xs"
                            : "border-border hover:bg-muted/40 text-muted-foreground"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-1">
                          <p className="font-semibold text-foreground truncate">{svc.code}</p>
                          <input
                            type="radio"
                            name="serviceSelection"
                            checked={isPicked}
                            onChange={() => setServiceId(svc.id)}
                            className="size-3.5 text-primary accent-primary shrink-0"
                          />
                        </div>
                        <p className="text-xs text-foreground font-medium truncate">
                          {svc.serviceName}
                        </p>
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground pt-1 border-t border-border/40">
                          <span className="capitalize">{svc.status.toLowerCase().replace(/_/g, " ")}</span>
                          <span className="text-[10px]">
                            {svc.promisedDate ? `Plazo: ${svc.promisedDate}` : "En curso"}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* PASO 3: ARCHIVOS DEL EXPEDIENTE Y DRIVE */}
          {(isPreselected || selectedService !== null) && (
            <div className="space-y-3 pt-3 border-t border-border">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="text-xs font-semibold">3. Archivos y Planos del Expediente</Label>
                  <p className="text-[11px] text-muted-foreground">
                    Elige uno o varios archivos desde Google Drive o agrégalos manualmente.
                  </p>
                </div>
                {existingDeliverables.length > 0 && (
                  <Badge variant="secondary" className="text-[10px]">
                    {existingDeliverables.length} entregable(s) ya en este servicio
                  </Badge>
                )}
              </div>

              {/* MODALIDAD SEGÚN TIPO DE PROYECTO */}
              {selectedService && (
                <div
                  className={`p-3 rounded-xl border text-xs flex items-start gap-2.5 ${
                    selectedService.serviceName.toLowerCase().includes("saneamiento") ||
                    selectedService.serviceName.toLowerCase().includes("sunarp") ||
                    selectedService.serviceName.toLowerCase().includes("licencia") ||
                    selectedService.serviceName.toLowerCase().includes("habilitaci")
                      ? "border-amber-500/30 bg-amber-500/5 text-amber-900 dark:text-amber-200"
                      : "border-blue-500/30 bg-blue-500/5 text-blue-900 dark:text-blue-200"
                  }`}
                >
                  <div className="shrink-0 mt-0.5">
                    {selectedService.serviceName.toLowerCase().includes("saneamiento") ||
                    selectedService.serviceName.toLowerCase().includes("sunarp") ||
                    selectedService.serviceName.toLowerCase().includes("licencia") ||
                    selectedService.serviceName.toLowerCase().includes("habilitaci") ? (
                      <span className="text-base">🏛️</span>
                    ) : (
                      <span className="text-base">📐</span>
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-foreground">
                      {selectedService.serviceName.toLowerCase().includes("saneamiento") ||
                      selectedService.serviceName.toLowerCase().includes("sunarp") ||
                      selectedService.serviceName.toLowerCase().includes("licencia") ||
                      selectedService.serviceName.toLowerCase().includes("habilitaci")
                        ? "Proyecto: Saneamiento Físico Legal (Entregas parciales por etapas)"
                        : "Proyecto: Arquitectura y Construcción (Entrega final consolidada)"}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      {selectedService.serviceName.toLowerCase().includes("saneamiento") ||
                      selectedService.serviceName.toLowerCase().includes("sunarp") ||
                      selectedService.serviceName.toLowerCase().includes("licencia") ||
                      selectedService.serviceName.toLowerCase().includes("habilitaci")
                        ? "Permite despachos independientes según el avance del trámite (SUNARP, Municipalidad) con plazos legales de respuesta."
                        : "Se suben todos los planos y modelos; el despacho oficial se ejecuta al término del proyecto tras verificar la culminación del contrato."}
                    </p>
                  </div>
                </div>
              )}

              {/* FLUJO DRIVE: PASO 1 - SUBIR EN GOOGLE DRIVE */}
              <div className="rounded-xl border border-blue-500/25 bg-blue-500/5 p-3.5 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="size-8 rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Folder className="size-4.5 fill-blue-500 text-blue-600 dark:text-blue-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-500/15 px-1.5 py-0.5 rounded">
                          Paso 1
                        </span>
                        <span className="text-xs font-semibold text-foreground">
                          Subir documentos a Google Drive
                        </span>
                      </div>
                      <p className="text-xs text-foreground font-medium mt-1 truncate">
                        Sede Cercado / {selectedCustomer?.district || "Distrito"} /{" "}
                        <span className="text-primary font-bold">
                          {selectedCustomer?.legalName || "Cliente"}
                        </span>
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        Abre la carpeta en Drive y arrastra tus planos CAD, memorias PDF o modelos 3D (almacenamiento institucional de 400 GB).
                      </p>
                    </div>
                  </div>

                  <Button
                    asChild
                    size="sm"
                    className="h-8 text-xs bg-blue-600 hover:bg-blue-700 text-white gap-1.5 shrink-0 shadow-xs self-start sm:self-auto"
                  >
                    <a
                      href={driveTargetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Abrir carpeta en Google Drive en una nueva pestaña"
                    >
                      <span>Abrir Drive</span>
                      <ExternalLink className="size-3.5" />
                    </a>
                  </Button>
                </div>
              </div>

              {/* FLUJO DRIVE: PASO 2 - SELECCIONAR Y VINCULAR AL CRM */}
              <div className="rounded-xl border border-border bg-card p-3 space-y-2.5 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-1.5 py-0.5 rounded">
                    Paso 2
                  </span>
                  <span className="text-xs font-semibold text-foreground">
                    Seleccionar archivos cargados
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <DrivePickerButton
                    mode="file"
                    multiSelect={true}
                    initialFolderId={selectedCustomer?.driveFolderId}
                    initialFolderName={selectedCustomer?.legalName}
                    onPickMultiple={handlePickMultipleDrive}
                    label="📁 Seleccionar archivos de Google Drive (Múltiple)"
                    className="gap-2 text-xs h-9 bg-primary text-primary-foreground hover:bg-primary/90 font-medium shadow-xs"
                  />

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 text-xs gap-1.5"
                    onClick={() => setShowManualAdd(!showManualAdd)}
                  >
                    <Plus className="size-3.5" />
                    <span>{showManualAdd ? "Ocultar link manual" : "+ Agregar link manual"}</span>
                  </Button>
                </div>
              </div>

              {/* FORMULARIO DE AGREGADO MANUAL */}
              {showManualAdd && (
                <div className="p-3 rounded-xl border border-border bg-muted/20 space-y-2.5">
                  <p className="text-xs font-medium text-foreground">Vincular archivo por enlace manual:</p>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="manualName" className="text-[11px]">Nombre del archivo / plano</Label>
                      <Input
                        id="manualName"
                        placeholder="Ej. Plano_Arquitectura_A01.dwg"
                        value={manualName}
                        onChange={(e) => setManualName(e.target.value)}
                        className="text-xs h-8"
                      />
                    </div>
                    <div>
                      <Label htmlFor="manualType" className="text-[11px]">Tipo de entregable</Label>
                      <select
                        id="manualType"
                        value={manualType}
                        onChange={(e) => setManualType(e.target.value as DeliverableType)}
                        className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-xs"
                      >
                        <option value="CAD_PLAN">Plano CAD (.dwg / .dxf)</option>
                        <option value="SUNARP_FILE">Expediente SUNARP / Memoria (.pdf)</option>
                        <option value="MUNICIPAL_LICENSE">Licencia Municipal</option>
                        <option value="VR_MODEL_360">Modelo VR 360</option>
                        <option value="OTHER">Otro documento</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <Label htmlFor="manualUrl" className="text-[11px]">Enlace de Google Drive / nube</Label>
                      <Input
                        id="manualUrl"
                        placeholder="https://drive.google.com/file/d/..."
                        value={manualUrl}
                        onChange={(e) => setManualUrl(e.target.value)}
                        className="text-xs h-8"
                      />
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    className="h-7 text-xs gap-1"
                    onClick={handleAddManualFile}
                    disabled={!manualName.trim() || !manualUrl.trim()}
                  >
                    <Plus className="size-3" />
                    <span>Agregar a la lista</span>
                  </Button>
                </div>
              )}

              {/* LISTA DE ARCHIVOS POR VINCULAR (STAGED FILES) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-foreground">
                    Archivos listos para registrar ({stagedFiles.length})
                  </span>
                  {stagedFiles.length > 0 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 text-[11px] text-destructive hover:text-destructive"
                      onClick={() => setStagedFiles([])}
                    >
                      Limpiar lista
                    </Button>
                  )}
                </div>

                {stagedFiles.length === 0 ? (
                  <div className="p-6 rounded-xl border border-dashed border-border text-center space-y-2 bg-muted/10">
                    <HardDrive className="size-8 mx-auto text-muted-foreground stroke-1" />
                    <p className="text-xs font-medium text-foreground">
                      No has seleccionado archivos todavía
                    </p>
                    <p className="text-[11px] text-muted-foreground max-w-sm mx-auto">
                      Haz clic en <strong>"Seleccionar archivos de Google Drive"</strong> para abrir la carpeta del cliente y marcar los planos o memorias que deseas registrar.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {stagedFiles.map((item, index) => (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-xl border border-border bg-card flex items-center justify-between gap-2.5 text-xs shadow-xs"
                      >
                        <div className="flex items-center gap-2.5 min-w-0 flex-1">
                          <span className="text-[11px] font-mono text-muted-foreground w-4">
                            {index + 1}.
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-foreground truncate" title={item.fileName}>
                              {item.fileName}
                            </p>
                            <p className="text-[10px] text-muted-foreground truncate" title={item.fileUrl}>
                              {item.fileUrl}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={item.type}
                            onChange={(e) =>
                              handleChangeStagedType(item.id, e.target.value as DeliverableType)
                            }
                            className="h-7 rounded-md border border-input bg-transparent px-2 text-[11px]"
                          >
                            <option value="CAD_PLAN">Plano CAD</option>
                            <option value="SUNARP_FILE">SUNARP / Memoria</option>
                            <option value="MUNICIPAL_LICENSE">Licencia</option>
                            <option value="VR_MODEL_360">Modelo VR</option>
                            <option value="OTHER">Otro</option>
                          </select>

                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                            onClick={() => handleRemoveStaged(item.id)}
                            title="Quitar de la lista"
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* MENSAJES DE ESTADO / PERMISOS / ERROR */}
          {isUnassigned && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-700 dark:text-blue-300 text-xs">
              <span className="text-sm">ℹ️</span>
              <span>
                Este servicio aún no tenía responsable asignado. Al guardar los entregables se te asignará automáticamente.
              </span>
            </div>
          )}

          {isTakenByOther && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-300 text-xs">
              <span className="text-sm">⚠️</span>
              <span>{permission && !permission.allowed ? permission.reason : null}</span>
            </div>
          )}

          {submitError && (
            <p className="text-xs text-destructive p-2 rounded-lg bg-destructive/10">
              {submitError}
            </p>
          )}

          {submitProgress && (
            <div className="flex items-center gap-2 text-xs text-primary p-2 rounded-lg bg-primary/10">
              <Loader2 className="size-3.5 animate-spin" />
              <span>{submitProgress}</span>
            </div>
          )}
        </div>

        {/* FOOTER */}
        <DialogFooter className="m-0 px-6 py-4.5 sm:py-5 border-t border-border bg-muted/20 shrink-0 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-xs text-muted-foreground w-full sm:w-auto">
            {stagedFiles.length > 0 ? (
              <span>
                <strong className="text-foreground">{stagedFiles.length}</strong> archivo(s) listo(s) para registrar.
              </span>
            ) : (
              <span>Completa los pasos para registrar entregables.</span>
            )}
          </div>

          <div className="flex items-center justify-end gap-2.5 w-full sm:w-auto">
            <Button
              type="button"
              variant="outline"
              size="default"
              className="h-10 px-4 text-xs font-medium cursor-pointer"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              size="default"
              disabled={
                isSubmitting ||
                isTakenByOther ||
                !selectedService ||
                stagedFiles.length === 0
              }
              onClick={handleSaveAll}
              className="h-10 px-5 gap-2 text-xs font-semibold shadow-xs cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  <span>Guardando...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="size-4" />
                  <span>
                    {stagedFiles.length > 0
                      ? `Guardar ${stagedFiles.length} entregable(s)`
                      : "Guardar entregables"}
                  </span>
                </>
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
