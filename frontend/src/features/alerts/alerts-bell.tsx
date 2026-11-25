"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Bell, Briefcase, ClipboardCheck, Send, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { deadlineLabel, todayInLima } from "@/features/alerts/alert-format";
import { AlertItem, AlertSection } from "@/features/alerts/alert-list";
import { useAlerts } from "@/features/alerts/use-alerts";
import { customerKeys, listCustomers } from "@/features/customers/services/customers.api";
import { nextActionLabel, serviceFileHref } from "@/features/services/ownership";
import { useMyActions } from "@/features/services/use-my-actions";

export function AlertsBell() {
  const [open, setOpen] = useState(false);
  const { services, dispatches, customers, total: alertsTotal } = useAlerts();
  const myActions = useMyActions();
  const today = todayInLima();

  // A service of mine that is also about to expire appears in both lists: count it once.
  const atRiskIds = new Set((services.data ?? []).map((service) => service.id));
  const myOnlyCount = (myActions.data ?? []).filter((service) => !atRiskIds.has(service.id)).length;
  const total = alertsTotal + myOnlyCount;

  // Customer names for the service alerts (same cached list other pages use).
  const customersQuery = useQuery({
    queryKey: customerKeys.list({ size: 100 }),
    queryFn: () => listCustomers({ size: 100 }),
    enabled: open,
  });
  const nameById = new Map(
    (customersQuery.data?.content ?? []).map((customer) => [customer.id, customer.legalName])
  );

  const isPending = services.isPending && dispatches.isPending && customers.isPending;
  const hasError =
    services.isError || dispatches.isError || customers.isError || myActions.isError;
  const close = () => setOpen(false);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={total > 0 ? `Notificaciones (${total})` : "Notificaciones"}
        >
          <Bell className="size-4" />
          {total > 0 ? (
            <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-semibold leading-none text-white dark:text-background">
              {total > 99 ? "99+" : total}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-[24rem] max-w-[calc(100vw-1.5rem)] gap-0 p-0">
        <div className="border-b border-border px-4 py-3">
          <p className="text-sm font-semibold">Notificaciones</p>
        </div>
        <div className="max-h-96 overflow-y-auto">
          {isPending ? (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">
              Cargando alertas...
            </p>
          ) : null}

          {!isPending && total === 0 && !hasError ? (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">
              No hay alertas por ahora.
            </p>
          ) : null}

          {hasError ? (
            <p className="px-4 py-3 text-sm text-destructive" role="alert">
              No se pudieron cargar algunas alertas.
            </p>
          ) : null}

          {myActions.data && myActions.data.length > 0 ? (
            <AlertSection
              icon={ClipboardCheck}
              title="Acciones pendientes para ti"
              count={myActions.data.length}
            >
              {myActions.data.map((service) => (
                <AlertItem
                  key={service.id}
                  href={serviceFileHref(service)}
                  title={`${nextActionLabel(service.status)}: ${service.code} — ${service.serviceName}`}
                  detail={`${nameById.get(service.customerId) ?? `Cliente #${service.customerId}`} · ${deadlineLabel(service.promisedDate, today)}`}
                  urgent={service.promisedDate < today}
                  onNavigate={close}
                />
              ))}
            </AlertSection>
          ) : null}

          {services.data && services.data.length > 0 ? (
            <AlertSection icon={Briefcase} title="Servicios por vencer" count={services.data.length}>
              {services.data.map((service) => (
                <AlertItem
                  key={service.id}
                  href={serviceFileHref(service)}
                  title={`${service.code} — ${service.serviceName}`}
                  detail={`${nameById.get(service.customerId) ?? `Cliente #${service.customerId}`} · ${deadlineLabel(service.promisedDate, today)}`}
                  urgent={service.promisedDate < today}
                  onNavigate={close}
                />
              ))}
            </AlertSection>
          ) : null}

          {dispatches.data && dispatches.data.length > 0 ? (
            <AlertSection icon={Send} title="Respuestas pendientes" count={dispatches.data.length}>
              {dispatches.data.map((dispatch) => (
                <AlertItem
                  key={dispatch.id}
                  href="/despachos"
                  title={dispatch.recipientEmail}
                  detail={
                    dispatch.responseDeadlineDate
                      ? `Respuesta esperada: ${deadlineLabel(dispatch.responseDeadlineDate, today).toLowerCase()}`
                      : "Esperando respuesta"
                  }
                  urgent={
                    dispatch.responseDeadlineDate !== null &&
                    dispatch.responseDeadlineDate < today
                  }
                  onNavigate={close}
                />
              ))}
            </AlertSection>
          ) : null}

          {customers.data && customers.data.length > 0 ? (
            <AlertSection icon={UserX} title="Clientes sin actividad" count={customers.data.length}>
              {customers.data.map((customer) => (
                <AlertItem
                  key={customer.id}
                  href={`/clientes/${customer.id}`}
                  title={customer.legalName}
                  detail="Sin contacto ni contratos en los últimos 6 meses"
                  urgent={false}
                  onNavigate={close}
                />
              ))}
            </AlertSection>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  );
}
