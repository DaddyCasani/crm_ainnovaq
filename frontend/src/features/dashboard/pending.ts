import type { ContractedService } from "@/lib/types";

export type PendingReason = "overdue" | "due-soon" | "unassigned";

export type PendingItem = {
  service: ContractedService;
  reasons: PendingReason[];
};

// Lower rank = more urgent. Anything with a deadline problem beats "just nobody has taken it".
function rank(reasons: PendingReason[]): number {
  if (reasons.includes("overdue")) return 0;
  if (reasons.includes("due-soon")) return 1;
  return 2;
}

/**
 * What the manager should look at first.
 *
 * A service is pending when it is at risk (the alerts list) OR it is ready for delivery and
 * nobody has taken it. A service that is both appears once with both reasons. "Overdue" comes from
 * the date itself (not from which list the service came from), so it stays right even if one of
 * the two sources failed to load.
 *
 * Order: overdue, then due soon, then only-unassigned; inside each group the closest promise date
 * first, and the lower id on a tie so the order is stable between refreshes.
 */
export function buildPending({
  atRisk,
  ready,
  today,
}: {
  atRisk: ContractedService[];
  ready: ContractedService[];
  today: string;
}): PendingItem[] {
  const atRiskIds = new Set(atRisk.map((service) => service.id));

  const candidates = new Map<number, ContractedService>();
  for (const service of [...atRisk, ...ready]) {
    if (isUnassigned(service) || atRiskIds.has(service.id)) {
      candidates.set(service.id, service);
    }
  }

  return [...candidates.values()]
    .map((service) => {
      const reasons: PendingReason[] = [];
      if (service.promisedDate < today) reasons.push("overdue");
      else if (atRiskIds.has(service.id)) reasons.push("due-soon");
      if (isUnassigned(service)) reasons.push("unassigned");
      return { service, reasons };
    })
    .sort(
      (a, b) =>
        rank(a.reasons) - rank(b.reasons) ||
        a.service.promisedDate.localeCompare(b.service.promisedDate) ||
        a.service.id - b.service.id
    );
}

function isUnassigned(service: ContractedService): boolean {
  return service.status === "READY_FOR_DELIVERY" && service.takenByUserId === null;
}
