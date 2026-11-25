"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Building2, ClipboardList, HardHat, Check, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { assignService, createService, serviceKeys, takeService } from "@/features/services/services/services.api";
import { customerKeys, listCustomers } from "@/features/customers/services/customers.api";
import { listUsers, userKeys } from "@/features/users/services/users.api";
import { useAuth } from "@/features/auth/auth-provider";
import { alertKeys } from "@/features/alerts/services/alerts.api";
import { errorMessage } from "@/lib/api";
import type { Customer } from "@/lib/types";

export function CreateServiceDialog({
  customerId: initialCustomerId,
  trigger,
}: {
  customerId?: number;
  trigger?: React.ReactNode;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);

  // Customer selection state
  const [customerSearch, setCustomerSearch] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  // Form fields
  const [projectType, setProjectType] = useState<"SANEAMIENTO" | "ARQUITECTURA" | "CONSTRUCCION">("SANEAMIENTO");
  const [serviceName, setServiceName] = useState("");
  const [businessDaysToComplete, setBusinessDaysToComplete] = useState("15");
  const [assignedMode, setAssignedMode] = useState<string>("ME");

  // Query customers if not preselected
  const customersQuery = useQuery({
    queryKey: customerKeys.list({ active: true, size: 100 }),
    queryFn: () => listCustomers({ active: true, size: 100 }),
    enabled: open && !initialCustomerId,
  });

  // Query users if admin
  const usersQuery = useQuery({
    queryKey: userKeys.list({ size: 100 }),
    queryFn: () => listUsers({ size: 100 }),
    enabled: open && user?.role === "ADMIN",
  });

  const filteredCustomers = useMemo(() => {
    const list = (customersQuery.data?.content ?? []).filter((c) => c.active);
    if (!customerSearch.trim()) return list.slice(0, 8);
    const q = customerSearch.toLowerCase().trim();
    return list
      .filter(
        (c) =>
          c.legalName.toLowerCase().includes(q) ||
          c.documentNumber.toLowerCase().includes(q) ||
          (c.district && c.district.toLowerCase().includes(q))
      )
      .slice(0, 10);
  }, [customersQuery.data?.content, customerSearch]);

  const handleTypeChange = (type: "SANEAMIENTO" | "ARQUITECTURA" | "CONSTRUCCION") => {
    setProjectType(type);
    if (type === "ARQUITECTURA" || type === "CONSTRUCCION") {
      setBusinessDaysToComplete("1");
    } else {
      setBusinessDaysToComplete("15");
    }
  };

  const effectiveCustomerId = initialCustomerId ?? selectedCustomer?.id;

  const mutation = useMutation({
    mutationFn: async () => {
      if (!effectiveCustomerId) throw new Error("Debes seleccionar un cliente.");

      const typeLabel =
        projectType === "ARQUITECTURA"
          ? "[Arquitectura]"
          : projectType === "CONSTRUCCION"
          ? "[Construcción]"
          : "[Saneamiento]";
      const fullName = `${typeLabel} ${serviceName.trim()}`;

      const created = await createService(effectiveCustomerId, {
        serviceName: fullName,
        businessDaysToComplete: parseInt(businessDaysToComplete, 10),
      });

      if (assignedMode === "ME") {
        try {
          await takeService(created.id);
        } catch {
          // service is already created
        }
      } else if (assignedMode !== "UNASSIGNED" && !isNaN(Number(assignedMode))) {
        try {
          await assignService(created.id, Number(assignedMode));
        } catch {
          // service is already created
        }
      }

      return created;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: serviceKeys.all });
      queryClient.invalidateQueries({ queryKey: alertKeys.all });
      if (effectiveCustomerId) {
        queryClient.invalidateQueries({ queryKey: customerKeys.auditLog(effectiveCustomerId) });
        queryClient.invalidateQueries({ queryKey: customerKeys.detail(effectiveCustomerId) });
      }
      setOpen(false);
      setServiceName("");
      setBusinessDaysToComplete(projectType === "SANEAMIENTO" ? "15" : "1");
      setSelectedCustomer(null);
      setCustomerSearch("");
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveCustomerId) return;
    if (!serviceName.trim() || isNaN(parseInt(businessDaysToComplete, 10))) return;
    mutation.mutate();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger ? (
          trigger
        ) : (
          <Button size="sm" className="gap-2 shadow-xs cursor-pointer">
            <Plus className="h-4 w-4" />
            Nuevo servicio
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleSubmit}>
          <DialogHeader className="pb-3 border-b border-border">
            <DialogTitle>Registrar nuevo servicio</DialogTitle>
            <DialogDescription className="text-xs">
              Crea un requerimiento operativo asociado a un cliente según el área de trabajo y política de entrega.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            {/* SELECCIÓN DE CLIENTE (Solo si no viene predeterminado por prop) */}
            {!initialCustomerId && (
              <div className="space-y-2">
                <Label className="text-xs font-semibold">Cliente / Titular *</Label>
                {selectedCustomer ? (
                  <div className="flex items-center justify-between p-3 rounded-xl border border-primary/30 bg-primary/5">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="size-9 rounded-xl bg-primary text-primary-foreground font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                        {selectedCustomer.legalName.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-foreground truncate">
                          {selectedCustomer.legalName}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {selectedCustomer.documentType} {selectedCustomer.documentNumber}
                          {selectedCustomer.district ? ` · 📍 ${selectedCustomer.district}` : ""}
                        </p>
                      </div>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-xs h-7 text-primary hover:text-primary hover:bg-primary/10"
                      onClick={() => setSelectedCustomer(null)}
                    >
                      Cambiar
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 size-4 text-muted-foreground" />
                      <Input
                        placeholder="Buscar por razón social, nombre o DNI/RUC..."
                        value={customerSearch}
                        onChange={(e) => setCustomerSearch(e.target.value)}
                        className="pl-9 text-xs"
                      />
                    </div>
                    <div className="max-h-44 overflow-y-auto space-y-1 rounded-xl border border-border p-1.5 bg-muted/20">
                      {customersQuery.isPending ? (
                        <p className="py-4 text-center text-xs text-muted-foreground">
                          Cargando directorio de clientes...
                        </p>
                      ) : filteredCustomers.length === 0 ? (
                        <p className="py-4 text-center text-xs text-muted-foreground">
                          {customerSearch
                            ? "No se encontró ningún cliente con ese criterio."
                            : "No hay clientes activos disponibles."}
                        </p>
                      ) : (
                        filteredCustomers.map((cust) => (
                          <button
                            key={cust.id}
                            type="button"
                            onClick={() => setSelectedCustomer(cust)}
                            className="w-full flex items-center justify-between p-2 rounded-lg text-left hover:bg-muted/80 transition-colors text-xs cursor-pointer group"
                          >
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="size-7 rounded-lg bg-primary/10 text-primary font-bold text-[10px] flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                                {cust.legalName.slice(0, 2).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <p className="font-semibold text-foreground truncate">
                                  {cust.legalName}
                                </p>
                                <p className="text-[10px] text-muted-foreground truncate">
                                  {cust.documentType} {cust.documentNumber}
                                  {cust.district ? ` · ${cust.district}` : ""}
                                </p>
                              </div>
                            </div>
                            <span className="text-[11px] text-primary font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                              Seleccionar →
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* TIPO DE PROYECTO */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold">Tipo de proyecto</Label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => handleTypeChange("SANEAMIENTO")}
                  className={`rounded-xl border p-2.5 text-center text-xs font-medium transition-all cursor-pointer flex flex-col items-center gap-1 ${
                    projectType === "SANEAMIENTO"
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs ring-2 ring-primary/20"
                      : "border-border hover:bg-muted text-muted-foreground"
                  }`}
                >
                  <ClipboardList className="size-4" />
                  <span>Saneamiento</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTypeChange("ARQUITECTURA")}
                  className={`rounded-xl border p-2.5 text-center text-xs font-medium transition-all cursor-pointer flex flex-col items-center gap-1 ${
                    projectType === "ARQUITECTURA"
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs ring-2 ring-primary/20"
                      : "border-border hover:bg-muted text-muted-foreground"
                  }`}
                >
                  <Building2 className="size-4" />
                  <span>Arquitectura</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleTypeChange("CONSTRUCCION")}
                  className={`rounded-xl border p-2.5 text-center text-xs font-medium transition-all cursor-pointer flex flex-col items-center gap-1 ${
                    projectType === "CONSTRUCCION"
                      ? "border-primary bg-primary/10 text-primary font-bold shadow-xs ring-2 ring-primary/20"
                      : "border-border hover:bg-muted text-muted-foreground"
                  }`}
                >
                  <HardHat className="size-4" />
                  <span>Construcción</span>
                </button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                {projectType === "SANEAMIENTO"
                  ? "📋 Saneamiento Legal: Entregas por etapas y expedientes (plazo estándar 15 días hábiles)."
                  : "🏛️ Entrega estándar en 1 día hábil (documentos y planos en un solo día según política)."}
              </p>
            </div>

            {/* NOMBRE DEL SERVICIO */}
            <div className="space-y-2">
              <Label htmlFor="serviceName" className="text-xs font-semibold">
                Nombre del servicio / Requerimiento *
              </Label>
              <Input
                id="serviceName"
                placeholder={
                  projectType === "ARQUITECTURA"
                    ? "Ej. Planos de distribución, Levantamiento arquitectónico, Renders..."
                    : projectType === "CONSTRUCCION"
                    ? "Ej. Memoria de cálculo, Presupuesto de obra, Metrados..."
                    : "Ej. Búsqueda catastral, Licencia de edificación, Rectificación de áreas..."
                }
                value={serviceName}
                onChange={(e) => setServiceName(e.target.value)}
                required
                className="text-xs"
              />
            </div>

            {/* PLAZO DE ENTREGA */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label htmlFor="businessDays" className="text-xs font-semibold">
                  Plazo de entrega (Días hábiles) *
                </Label>
                <Input
                  id="businessDays"
                  type="number"
                  min="1"
                  max="365"
                  value={businessDaysToComplete}
                  onChange={(e) => setBusinessDaysToComplete(e.target.value)}
                  required
                  className="text-xs"
                />
                <p className="text-[10px] text-muted-foreground">
                  Excluye sábados, domingos y feriados oficiales.
                </p>
              </div>

              {/* ASIGNACIÓN DE RESPONSABLE */}
              <div className="space-y-2">
                <Label htmlFor="assignedMode" className="text-xs font-semibold">
                  Responsable inicial
                </Label>
                <select
                  id="assignedMode"
                  value={assignedMode}
                  onChange={(e) => setAssignedMode(e.target.value)}
                  className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                >
                  {user && (
                    <option value="ME">
                      Asignarme a mí ({user.email.split("@")[0]})
                    </option>
                  )}
                  <option value="UNASSIGNED">Sin asignar (Bandeja general)</option>
                  {user?.role === "ADMIN" &&
                    (usersQuery.data?.content ?? [])
                      .filter((u) => u.active && u.email !== user?.email)
                      .map((u) => (
                        <option key={u.id} value={String(u.id)}>
                          Asignar a: {u.email.split("@")[0]} ({u.role})
                        </option>
                      ))}
                </select>
                <p className="text-[10px] text-muted-foreground">
                  {assignedMode === "UNASSIGNED"
                    ? "Quedará disponible para ser tomado por el equipo."
                    : "Aparecerá en el briefing del responsable."}
                </p>
              </div>
            </div>
          </div>

          {mutation.isError ? (
            <p className="text-xs text-destructive mb-3" role="alert">
              {errorMessage(mutation.error, "No se pudo crear el servicio.")}
            </p>
          ) : null}

          <DialogFooter className="pt-3 border-t border-border flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={!effectiveCustomerId || !serviceName.trim() || mutation.isPending}
            >
              {mutation.isPending ? "Registrando..." : "Crear servicio"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
