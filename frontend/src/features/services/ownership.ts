import type { ContractedService, ServiceStatus } from "@/lib/types";

/** The logged-in user as the session knows it (decoded from the token). */
export type Actor = { email: string; role: string } | null;

export type ActionPermission = { allowed: true } | { allowed: false; reason: string };

/**
 * Mirrors the backend rule (UX only, the backend enforces it): acting on a service (mark ready,
 * dispatch) is for its owner or an ADMIN, and a service nobody has taken can't be acted on yet.
 */
export function actionPermission(service: ContractedService, user: Actor): ActionPermission {
  if (service.takenByUserId === null) {
    return {
      allowed: false,
      reason:
        user?.role === "ADMIN"
          ? "Toma el servicio o asígnalo a alguien para continuar."
          : "Toma el servicio para continuar.",
    };
  }
  if (user?.role === "ADMIN" || (user !== null && service.takenByEmail === user.email)) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: `Lo tiene asignado ${service.takenByEmail ?? "otra persona"}: solo su responsable o un admin puede hacerlo.`,
  };
}

const ACTIVE: ServiceStatus[] = ["IN_PROGRESS", "READY_FOR_DELIVERY"];

/** The next thing someone must do on an active service; null when there is nothing left to do. */
export function nextActionLabel(status: ServiceStatus): string | null {
  if (status === "IN_PROGRESS") return "Marcar listo";
  if (status === "READY_FOR_DELIVERY") return "Despachar";
  return null;
}

/** "My pending actions": the services I own that still have work to do, most urgent first. */
export function myPendingActions(services: ContractedService[]): ContractedService[] {
  return services
    .filter((service) => ACTIVE.includes(service.status))
    .sort((a, b) => a.promisedDate.localeCompare(b.promisedDate) || a.id - b.id);
}

/** Where "take this action" leads: the customer's file, on the Services tab, on that service. */
export function serviceFileHref(service: Pick<ContractedService, "id" | "customerId">): string {
  return `/clientes/${service.customerId}?tab=servicios&service=${service.id}`;
}
