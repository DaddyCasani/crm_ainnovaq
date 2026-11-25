import type { ServiceStatus } from "@/lib/types";

// What Next.js hands us for `?x=...`: nothing, one value, or a list when the key is repeated.
export type RawSearchParam = string | string[] | undefined;

// `satisfies` makes the compiler fail if a new ServiceStatus is added and forgotten here.
const SERVICE_STATUSES = {
  IN_PROGRESS: true,
  READY_FOR_DELIVERY: true,
  DELIVERED: true,
  CANCELLED: true,
} satisfies Record<ServiceStatus, true>;

/**
 * The URL is user-editable, so a status is only accepted if it is exactly one of ours.
 * Anything else (typo, repeated key, empty) means "no filter" rather than a request the API rejects.
 */
export function parseServiceStatus(raw: RawSearchParam): ServiceStatus | undefined {
  return (Object.keys(SERVICE_STATUSES) as ServiceStatus[]).find((status) => status === raw);
}

/** `?active=true|false`; anything else means "no filter". */
export function parseActive(raw: RawSearchParam): boolean | undefined {
  if (raw === "true") return true;
  if (raw === "false") return false;
  return undefined;
}
