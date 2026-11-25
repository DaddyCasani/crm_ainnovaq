"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Users } from "lucide-react";
import { TableSkeleton } from "@/components/table-skeleton";
import { EmptyState } from "@/components/empty-state";
import { customerKeys, listCustomers } from "@/features/customers/services/customers.api";
import { DASHBOARD_STALE_MS } from "./use-dashboard-stats";

function timeAgo(isoDate: string): string {
  const diff = Date.now() - new Date(isoDate).getTime();
  const days = Math.floor(diff / 86_400_000);
  if (days === 0) return "Hoy";
  if (days === 1) return "Ayer";
  if (days < 7) return `Hace ${days} días`;
  if (days < 30) return `Hace ${Math.floor(days / 7)} sem.`;
  return `Hace ${Math.floor(days / 30)} mes.`;
}

export function RecentActivity() {
  const query = useQuery({
    queryKey: customerKeys.list({ size: 5 }),
    queryFn: () => listCustomers({ size: 5 }),
    staleTime: DASHBOARD_STALE_MS,
  });

  const customers = query.data?.content ?? [];

  return (
    <section aria-labelledby="recent-heading" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 id="recent-heading" className="text-lg font-semibold tracking-tight">
          Clientes recientes
        </h2>
        <Link href="/clientes" className="text-xs text-muted-foreground underline-offset-4 hover:underline">
          Ver todos
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {query.isPending ? <TableSkeleton rows={5} /> : null}
        {!query.isPending && customers.length === 0 ? (
          <EmptyState icon={Users} title="Sin clientes registrados aún" />
        ) : null}

        {customers.length > 0 ? (
          <ul className="divide-y divide-border">
            {customers.map((customer) => (
              <li key={customer.id}>
                <Link
                  href={`/clientes/${customer.id}`}
                  className="flex items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-muted"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-stat-blue text-stat-blue-foreground text-xs font-bold uppercase">
                      {customer.legalName.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{customer.legalName}</p>
                      <p className="text-xs text-muted-foreground">{customer.documentType} {customer.documentNumber}</p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <span className={`text-xs font-medium ${customer.active ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"}`}>
                      {customer.active ? "Activo" : "Inactivo"}
                    </span>
                    <p className="text-xs text-muted-foreground">{timeAgo(customer.updatedAt)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}
