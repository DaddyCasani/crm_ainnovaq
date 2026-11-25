"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { CircleCheck } from "lucide-react";
import { EmptyState } from "@/components/empty-state";
import { TableSkeleton } from "@/components/table-skeleton";
import { Badge } from "@/components/ui/badge";
import { deadlineLabel, todayInLima } from "@/features/alerts/alert-format";
import { customerKeys, listCustomers } from "@/features/customers/services/customers.api";
import { nextActionLabel, serviceFileHref } from "@/features/services/ownership";
import { useMyActions } from "@/features/services/use-my-actions";
import { DASHBOARD_STALE_MS } from "./use-dashboard-stats";

// Same idea as "Pendientes priorizados": a glance, five rows.
const MAX_ROWS = 5;

/**
 * "Mis acciones pendientes": only what is assigned to ME (taken by me, or given to me by an
 * admin). Each row leads to the customer's file, on that service, where the action is done.
 */
export function MyActions() {
  const actionsQuery = useMyActions({ staleTime: DASHBOARD_STALE_MS });
  // Same key as the other dashboard block: names are fetched once for both.
  const customersQuery = useQuery({
    queryKey: customerKeys.list({ size: 100 }),
    queryFn: () => listCustomers({ size: 100 }),
    staleTime: DASHBOARD_STALE_MS,
  });

  const today = todayInLima();
  const isPending = actionsQuery.isPending || customersQuery.isPending;
  const all = actionsQuery.data ?? [];
  const rows = all.slice(0, MAX_ROWS);
  const nameById = new Map(
    (customersQuery.data?.content ?? []).map((customer) => [customer.id, customer.legalName])
  );

  return (
    <section aria-labelledby="my-actions-heading" className="space-y-3">
      <h2 id="my-actions-heading" className="text-lg font-semibold tracking-tight">
        Mis acciones pendientes
        {!isPending && all.length > 0 ? (
          <span className="ml-2 text-sm font-normal text-muted-foreground">({all.length})</span>
        ) : null}
      </h2>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {isPending ? <TableSkeleton rows={2} /> : null}

        {!isPending && actionsQuery.isError ? (
          <p className="px-6 py-10 text-center text-sm text-destructive" role="alert">
            No disponible
          </p>
        ) : null}

        {!isPending && !actionsQuery.isError && rows.length === 0 ? (
          <EmptyState icon={CircleCheck} title="No tienes acciones asignadas" />
        ) : null}

        {!isPending && rows.length > 0 ? (
          <ul className="divide-y divide-border">
            {rows.map((service) => (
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
                        service.promisedDate < today
                          ? "truncate text-xs text-destructive"
                          : "truncate text-xs text-muted-foreground"
                      }
                    >
                      {nameById.get(service.customerId) ?? `Cliente #${service.customerId}`} ·{" "}
                      {deadlineLabel(service.promisedDate, today)}
                    </p>
                  </div>
                  <Badge
                    variant="secondary"
                    className={
                      service.status === "READY_FOR_DELIVERY"
                        ? "shrink-0 bg-stat-amber text-stat-amber-foreground"
                        : "shrink-0 bg-stat-blue text-stat-blue-foreground"
                    }
                  >
                    {nextActionLabel(service.status)}
                  </Badge>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}

        {!isPending && all.length > rows.length ? (
          <p className="border-t border-border px-4 py-3 text-xs text-muted-foreground">
            Mostrando {rows.length} de {all.length} acciones.
          </p>
        ) : null}
      </div>
    </section>
  );
}
