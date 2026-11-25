"use client";

import { useQuery } from "@tanstack/react-query";
import { useAlerts } from "@/features/alerts/use-alerts";
import { countCustomers, customerKeys } from "@/features/customers/services/customers.api";
import { countServices, serviceKeys } from "@/features/services/services/services.api";

// The dashboard is an overview, not a live feed. Our own mutations invalidate its queries right
// away (their keys hang from `all`), so this only bounds how stale OTHER users' changes can look.
// Every query on this screen uses it, so the cards and the priority list refresh at the same pace.
export const DASHBOARD_STALE_MS = 60_000;
const COUNT_STALE_MS = DASHBOARD_STALE_MS;

export type StatState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; value: number };

export type DashboardStats = {
  activeCustomers: StatState;
  inProgressServices: StatState;
  readyServices: StatState;
  atRisk: StatState;
};

function toState(query: { isPending: boolean; isError: boolean; data: number | undefined }): StatState {
  if (query.isError) return { status: "error" };
  if (query.isPending || query.data === undefined) return { status: "loading" };
  return { status: "ready", value: query.data };
}

/**
 * The four dashboard numbers. Each one is its own query, so they load in parallel and a failure in
 * one only affects its own card.
 */
export function useDashboardStats(): DashboardStats {
  const activeCustomers = useQuery({
    queryKey: customerKeys.count({ active: true }),
    queryFn: () => countCustomers({ active: true }),
    staleTime: COUNT_STALE_MS,
  });
  const inProgressServices = useQuery({
    queryKey: serviceKeys.count("IN_PROGRESS"),
    queryFn: () => countServices("IN_PROGRESS"),
    staleTime: COUNT_STALE_MS,
  });
  const readyServices = useQuery({
    queryKey: serviceKeys.count("READY_FOR_DELIVERY"),
    queryFn: () => countServices("READY_FOR_DELIVERY"),
    staleTime: COUNT_STALE_MS,
  });

  // Same queries as the bell in the topbar (same keys), so no extra requests.
  const alerts = useAlerts();
  const sources = [alerts.services, alerts.dispatches, alerts.customers];
  // A partial sum would silently understate the risk, so ANY failing source means "unavailable".
  const atRisk: StatState = sources.some((source) => source.isError)
    ? { status: "error" }
    : sources.some((source) => source.isPending)
      ? { status: "loading" }
      : { status: "ready", value: alerts.total };

  return {
    activeCustomers: toState(activeCustomers),
    inProgressServices: toState(inProgressServices),
    readyServices: toState(readyServices),
    atRisk,
  };
}
