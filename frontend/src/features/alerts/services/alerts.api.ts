import { api } from "@/lib/api";
import type { ContractedService, Customer, Dispatch } from "@/lib/types";

export const alertKeys = {
  all: ["alerts"] as const,
  services: () => [...alertKeys.all, "services"] as const,
  dispatches: () => [...alertKeys.all, "dispatches"] as const,
  customers: () => [...alertKeys.all, "customers"] as const,
};

// Services IN_PROGRESS / READY_FOR_DELIVERY promised for today + 2 business days or earlier.
export function listServicesAtRisk(): Promise<ContractedService[]> {
  return api("/services/at-risk");
}

// Dispatches waiting on an external entity whose response deadline is overdue or near.
export function listDispatchesAtRisk(): Promise<Dispatch[]> {
  return api("/dispatches/at-risk");
}

// Active customers with no contact and no new contract in the last 6 months.
export function listCustomersAtRisk(): Promise<Customer[]> {
  return api("/customers/at-risk");
}
