"use client";

import { useQuery } from "@tanstack/react-query";
import { myPendingActions } from "@/features/services/ownership";
import { listServices, serviceKeys } from "@/features/services/services/services.api";

// 100 is the backend's maximum page size; nobody is expected to own more active services.
const MY_SERVICES_PAGE_SIZE = 100;

/**
 * The services the logged-in user owns that still have work to do ("Acciones pendientes"),
 * most urgent first. The dashboard and the bell call it with the same key, so it is ONE
 * request shared by both. Polls every minute like the alerts, so an admin assigning
 * something shows up without reloading.
 */
export function useMyActions(options?: { staleTime?: number; enabled?: boolean }) {
  return useQuery({
    queryKey: serviceKeys.list({ mine: true, size: MY_SERVICES_PAGE_SIZE }),
    queryFn: () => listServices({ mine: true, size: MY_SERVICES_PAGE_SIZE }),
    select: (page) => myPendingActions(page.content),
    refetchInterval: 60_000,
    staleTime: options?.staleTime,
    enabled: options?.enabled,
  });
}
