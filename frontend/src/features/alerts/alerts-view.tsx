"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Briefcase, CircleCheck, Search, Send, UserX } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { TableSkeleton } from "@/components/table-skeleton";
import { Input } from "@/components/ui/input";
import { deadlineLabel, todayInLima } from "@/features/alerts/alert-format";
import { AlertItem, AlertSection } from "@/features/alerts/alert-list";
import { useAlerts } from "@/features/alerts/use-alerts";
import { customerKeys, listCustomers } from "@/features/customers/services/customers.api";
import { serviceFileHref } from "@/features/services/ownership";

type FilterType = "all" | "services" | "dispatches" | "customers" | "overdue";

const FILTER_CHIPS: { value: FilterType; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "services", label: "Servicios" },
  { value: "dispatches", label: "Despachos" },
  { value: "customers", label: "Sin actividad" },
  { value: "overdue", label: "Solo vencidos" },
];

function SourceError({ message }: { message: string }) {
  return (
    <p className="border-b border-border px-4 py-3 text-sm text-destructive last:border-b-0" role="alert">
      {message}
    </p>
  );
}

export function AlertsView() {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterType>("all");

  const { services, dispatches, customers } = useAlerts();
  const today = todayInLima();

  const customersQuery = useQuery({
    queryKey: customerKeys.list({ size: 100 }),
    queryFn: () => listCustomers({ size: 100 }),
  });
  const nameById = new Map(
    (customersQuery.data?.content ?? []).map((c) => [c.id, c.legalName])
  );

  const q = search.trim().toLowerCase();

  const filteredServices = useMemo(() => {
    if (!services.data) return [];
    return services.data.filter((s) => {
      if (filter === "dispatches" || filter === "customers") return false;
      if (filter === "overdue" && s.promisedDate >= today) return false;
      if (!q) return true;
      const name = nameById.get(s.customerId) ?? "";
      return (
        s.code.toLowerCase().includes(q) ||
        s.serviceName.toLowerCase().includes(q) ||
        name.toLowerCase().includes(q)
      );
    });
  }, [services.data, filter, q, today, nameById]);

  const filteredDispatches = useMemo(() => {
    if (!dispatches.data) return [];
    return dispatches.data.filter((d) => {
      if (filter === "services" || filter === "customers") return false;
      if (filter === "overdue" && (!d.responseDeadlineDate || d.responseDeadlineDate >= today)) return false;
      if (!q) return true;
      return d.recipientEmail.toLowerCase().includes(q);
    });
  }, [dispatches.data, filter, q, today]);

  const filteredCustomers = useMemo(() => {
    if (!customers.data) return [];
    return customers.data.filter((c) => {
      if (filter === "services" || filter === "dispatches" || filter === "overdue") return false;
      if (!q) return true;
      return c.legalName.toLowerCase().includes(q);
    });
  }, [customers.data, filter, q]);

  const sources = [services, dispatches, customers];
  const isPending = sources.every((s) => s.isPending);
  const hasError = sources.some((s) => s.isError);
  const totalVisible = filteredServices.length + filteredDispatches.length + filteredCustomers.length;
  const isEmpty = !isPending && !hasError && totalVisible === 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Buscar por cliente, código o correo..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {FILTER_CHIPS.map((chip) => (
            <button
              key={chip.value}
              type="button"
              onClick={() => setFilter(chip.value)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                filter === chip.value
                  ? "bg-foreground text-background"
                  : "bg-muted text-muted-foreground hover:bg-muted/70"
              }`}
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {isPending ? <TableSkeleton /> : null}
        {isEmpty ? (
          <EmptyState
            icon={CircleCheck}
            title={q || filter !== "all" ? "Sin resultados para esta búsqueda" : "Todo al día: no hay alertas de riesgo"}
          />
        ) : null}

        {services.isError ? <SourceError message="No se pudieron cargar los servicios por vencer." /> : null}
        {dispatches.isError ? <SourceError message="No se pudieron cargar las respuestas pendientes." /> : null}
        {customers.isError ? <SourceError message="No se pudieron cargar los clientes sin actividad." /> : null}

        {filteredServices.length > 0 ? (
          <AlertSection icon={Briefcase} title="Servicios por vencer" count={filteredServices.length}>
            {filteredServices.map((service) => {
              const clientName = nameById.get(service.customerId) ?? `Cliente #${service.customerId}`;
              const isOverdue = service.promisedDate < today;
              return (
                <AlertItem
                  key={service.id}
                  href={serviceFileHref(service)}
                  title={`${service.code} — ${service.serviceName}`}
                  detail={`${clientName} · ${deadlineLabel(service.promisedDate, today)}`}
                  description={
                    isOverdue
                      ? "Requiere atención inmediata. El plazo de entrega ya venció."
                      : "El plazo de entrega se acerca. Verifica el avance del servicio."
                  }
                  urgent={isOverdue}
                />
              );
            })}
          </AlertSection>
        ) : null}

        {filteredDispatches.length > 0 ? (
          <AlertSection icon={Send} title="Respuestas pendientes" count={filteredDispatches.length}>
            {filteredDispatches.map((dispatch) => {
              const isOverdue =
                dispatch.responseDeadlineDate !== null && dispatch.responseDeadlineDate < today;
              return (
                <AlertItem
                  key={dispatch.id}
                  href="/despachos"
                  title={dispatch.recipientEmail}
                  detail={
                    dispatch.responseDeadlineDate
                      ? `Respuesta esperada: ${deadlineLabel(dispatch.responseDeadlineDate, today).toLowerCase()}`
                      : "Esperando respuesta del cliente"
                  }
                  description={
                    isOverdue
                      ? "El cliente no ha respondido dentro del plazo pactado."
                      : "Despacho enviado. Pendiente confirmación de recepción del cliente."
                  }
                  urgent={isOverdue}
                />
              );
            })}
          </AlertSection>
        ) : null}

        {filteredCustomers.length > 0 ? (
          <AlertSection icon={UserX} title="Clientes sin actividad" count={filteredCustomers.length}>
            {filteredCustomers.map((customer) => (
              <AlertItem
                key={customer.id}
                href={`/clientes/${customer.id}`}
                title={customer.legalName}
                detail="Sin contacto ni contratos en los últimos 6 meses"
                description="Considera retomar contacto para no perder la relación comercial."
                urgent={false}
              />
            ))}
          </AlertSection>
        ) : null}
      </div>
    </div>
  );
}
