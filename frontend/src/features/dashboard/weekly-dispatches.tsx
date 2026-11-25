"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Send } from "lucide-react";
import { TableSkeleton } from "@/components/table-skeleton";
import { EmptyState } from "@/components/empty-state";
import { dispatchKeys, listDispatches } from "@/features/dispatches/services/dispatches.api";
import { DASHBOARD_STALE_MS } from "./use-dashboard-stats";

function startOfWeekLima(): string {
  const now = new Date(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Lima" }).format(new Date()));
  const d = new Date(now);
  d.setDate(d.getDate() - d.getDay());
  return d.toISOString().split("T")[0];
}

export function WeeklyDispatches() {
  const query = useQuery({
    queryKey: [...dispatchKeys.list(), "weekly"],
    queryFn: () => listDispatches({ size: 20 }),
    staleTime: DASHBOARD_STALE_MS,
  });

  const weekStart = startOfWeekLima();
  const allDispatches = query.data?.content ?? [];
  const weekDispatches = allDispatches.filter((d) => d.dispatchedAt.slice(0, 10) >= weekStart);
  const totalWeek = weekDispatches.length;
  const sentCount = weekDispatches.filter((d) => d.dispatchStatus === "SENT").length;

  return (
    <section aria-labelledby="dispatches-heading" className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 id="dispatches-heading" className="text-lg font-semibold tracking-tight">
          Despachos esta semana
        </h2>
        <Link href="/despachos" className="text-xs text-muted-foreground underline-offset-4 hover:underline">
          Ver todos
        </Link>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-card">
        {query.isPending ? <TableSkeleton rows={3} /> : null}

        {!query.isPending && totalWeek === 0 ? (
          <EmptyState icon={Send} title="Sin despachos esta semana" />
        ) : null}

        {!query.isPending && totalWeek > 0 ? (
          <>
            <div className="grid grid-cols-2 divide-x divide-border border-b border-border">
              <div className="px-6 py-4 text-center">
                <p className="text-3xl font-semibold tracking-tight">{totalWeek}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">Total enviados</p>
              </div>
              <div className="px-6 py-4 text-center">
                <p className="text-3xl font-semibold tracking-tight text-emerald-600 dark:text-emerald-400">
                  {sentCount}
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">Exitosos</p>
              </div>
            </div>
            <ul className="divide-y divide-border">
              {weekDispatches.slice(0, 5).map((d) => (
                <li key={d.id}>
                  <Link
                    href="/despachos"
                    className="flex items-center justify-between gap-4 px-4 py-2.5 transition-colors hover:bg-muted"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{d.recipientEmail}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Intl.DateTimeFormat("es-PE", { day: "2-digit", month: "short" }).format(
                          new Date(d.dispatchedAt)
                        )}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        d.dispatchStatus === "SENT"
                          ? "bg-stat-green text-stat-green-foreground"
                          : "bg-stat-red text-stat-red-foreground"
                      }`}
                    >
                      {d.dispatchStatus === "SENT" ? "Enviado" : "Fallido"}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </div>
    </section>
  );
}
