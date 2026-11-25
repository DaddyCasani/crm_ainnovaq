"use client";

import { useQuery } from "@tanstack/react-query";
import {
  alertKeys,
  listCustomersAtRisk,
  listDispatchesAtRisk,
  listServicesAtRisk,
} from "./services/alerts.api";

// The alerts depend on the calendar, not on user actions, so they are polled.
const REFRESH_MS = 60_000;

export function useAlerts() {
  const services = useQuery({
    queryKey: alertKeys.services(),
    queryFn: listServicesAtRisk,
    refetchInterval: REFRESH_MS,
  });
  const dispatches = useQuery({
    queryKey: alertKeys.dispatches(),
    queryFn: listDispatchesAtRisk,
    refetchInterval: REFRESH_MS,
  });
  const customers = useQuery({
    queryKey: alertKeys.customers(),
    queryFn: listCustomersAtRisk,
    refetchInterval: REFRESH_MS,
  });

  const total =
    (services.data?.length ?? 0) +
    (dispatches.data?.length ?? 0) +
    (customers.data?.length ?? 0);

  return { services, dispatches, customers, total };
}
