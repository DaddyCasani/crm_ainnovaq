"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CircleCheck } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { Badge } from "@/components/ui/badge";
import { TableSkeleton } from "@/components/table-skeleton";
import { deadlineLabel, todayInLima } from "@/features/alerts/alert-format";
import { useAlerts } from "@/features/alerts/use-alerts";
import { customerKeys, listCustomers } from "@/features/customers/services/customers.api";
import { serviceFileHref } from "@/features/services/ownership";
import { listServices, serviceKeys } from "@/features/services/services/services.api";
import { buildPending, type PendingReason } from "./pending";
import { DASHBOARD_STALE_MS } from "./use-dashboard-stats";

// The dashboard is a glance, not a worklist: five rows, the rest live in their own screens.
const MAX_ROWS = 5;
// 100 is the backend's maximum page size (same request as the "Sin asignar" screen).
const READY_PAGE_SIZE = 100;

const REASON: Record<PendingReason, { label: string; className: string }> = {
  overdue: { label: "Vencido", className: "bg-stat-red text-stat-red-foreground" },
  "due-soon": { label: "Por vencer", className: "bg-stat-amber text-stat-amber-foreground" },
  unassigned: { label: "Sin asignar", className: "bg-stat-blue text-stat-blue-foreground" },
};

export function PendingList() {
  // Same keys as the bell, /alertas and /servicios/sin-asignar: the cache is shared, so this
  // block adds no requests of its own when those screens (or the stat cards) already asked.
  const { services: atRiskQuery } = useAlerts();
  const readyQuery = useQuery({
    queryKey: serviceKeys.list({ status: "READY_FOR_DELIVERY", size: READY_PAGE_SIZE }),
    queryFn: () => listServices({ status: "READY_FOR_DELIVERY", size: READY_PAGE_SIZE }),
    staleTime: DASHBOARD_STALE_MS,
  });
  const customersQuery = useQuery({
    queryKey: customerKeys.list({ size: 100 }),
    queryFn: () => listCustomers({ size: 100 }),
    staleTime: DASHBOARD_STALE_MS,
  });

  const today = todayInLima();
  // Wait for the names too: painting "Cliente #2" and swapping it a moment later looks broken.
  // (If the names fail to load, `isPending` turns false and the "Cliente #id" fallback is used.)
  const isPending = atRiskQuery.isPending || readyQuery.isPending || customersQuery.isPending;
  const failures = [atRiskQuery, readyQuery].filter((query) => query.isError).length;

  const pending = buildPending({
    atRisk: atRiskQuery.data ?? [],
    ready: readyQuery.data?.content ?? [],
    today,
  });
  const rows = pending.slice(0, MAX_ROWS);
  const hiddenCount = pending.length - rows.length;
  const readyIsIncomplete =
    (readyQuery.data?.totalElements ?? 0) > (readyQuery.data?.content.length ?? 0);

  const nameById = new Map(
    (customersQuery.data?.content ?? []).map((customer) => [customer.id, customer.legalName])
  );

  return (
    <section aria-labelledby="pending-heading" className="space-y-3">
      <h2 id="pending-heading" className="text-lg font-semibold tracking-tight">
        Pendientes priorizados
      </h2>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {isPending ? <TableSkeleton rows={3} /> : null}

        {!isPending && failures === 2 ? (
          <p className="px-6 py-10 text-center text-sm text-destructive" role="alert">
            No disponible
          </p>
        ) : null}

        {!isPending && failures === 0 && rows.length === 0 ? (
          <EmptyState icon={CircleCheck} title="Todo al día" />
        ) : null}

        {!isPending && failures === 1 ? (
          <p className="border-b border-border px-4 py-3 text-sm text-destructive" role="alert">
            Algunos pendientes no se pudieron cargar.
          </p>
        ) : null}

        {!isPending && rows.length > 0 ? (
          <ul className="divide-y divide-border">
            {rows.map(({ service, reasons }) => (
              <li key={service.id}>
                <Link
                  href={serviceFileHref(service)}
                  className="flex flex-col gap-2 px-4 py-3 transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {service.code} — {service.serviceName}
                    </p>
                    <p
                      className={
                        reasons.includes("overdue")
                          ? "truncate text-xs text-destructive"
                          : "truncate text-xs text-muted-foreground"
                      }
                    >
                      {nameById.get(service.customerId) ?? `Cliente #${service.customerId}`} ·{" "}
                      {deadlineLabel(service.promisedDate, today)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-1.5">
                    {reasons.map((reason) => (
                      <Badge key={reason} variant="secondary" className={REASON[reason].className}>
                        {REASON[reason].label}
                      </Badge>
                    ))}
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}

        {!isPending && (hiddenCount > 0 || readyIsIncomplete) ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border px-4 py-3 text-xs text-muted-foreground">
            {hiddenCount > 0 ? (
              <span>
                Mostrando {rows.length} de {pending.length} pendientes.
              </span>
            ) : null}
            {readyIsIncomplete ? (
              <span>Solo se revisaron los primeros {READY_PAGE_SIZE} servicios por despachar.</span>
            ) : null}
            <Link href="/alertas" className="font-medium text-foreground underline-offset-4 hover:underline">
              Ver alertas
            </Link>
            <Link
              href="/servicios/sin-asignar"
              className="font-medium text-foreground underline-offset-4 hover:underline"
            >
              Ver sin asignar
            </Link>
          </div>
        ) : null}
      </div>
    </section>
  );
}
