import type {
  ContactChannel,
  ContactHistory,
  ContractedService,
  Customer,
  Dispatch,
} from "@/lib/types";

type EventBase = {
  /** Unique and stable (e.g. "contact-5"): used as the React key. */
  id: string;
  /** ISO instant, as sent by the backend. */
  occurredAt: string;
};

export type TimelineEvent =
  | (EventBase & { kind: "customer_registered"; customerName: string })
  | (EventBase & {
      kind: "contact";
      channel: ContactChannel;
      summary: string;
      detail: string | null;
    })
  | (EventBase & {
      kind: "service_contracted";
      serviceCode: string;
      serviceName: string;
    })
  | (EventBase & {
      kind: "dispatch_sent";
      serviceCode: string | null;
      recipientEmail: string;
      documentNames: string[];
    })
  | (EventBase & {
      kind: "dispatch_viewed";
      serviceCode: string | null;
      recipientEmail: string;
    });

export type TimelineEventKind = TimelineEvent["kind"];

export type TimelineInput = {
  customer: Customer;
  contacts: ContactHistory[];
  services: ContractedService[];
  dispatches: Dispatch[];
};

/**
 * Tie-break when two events happen at the exact same instant: the one that comes later in the
 * story ranks higher, and the newest-first sort shows it first (seen > sent > contact >
 * contracted > registered).
 */
const KIND_RANK: Record<TimelineEventKind, number> = {
  customer_registered: 0,
  service_contracted: 1,
  contact: 2,
  dispatch_sent: 3,
  dispatch_viewed: 4,
};

/**
 * Merges everything we know about a customer into ONE list, newest first.
 *
 * Pure: no React, no network, does not modify its inputs. Notes:
 * - A dispatch only counts as "sent" when its status is SENT (a FAILED one never reached anyone).
 * - "Seen by the client" is a separate event, only when firstAccessedAt is not null.
 * - Dispatches only know their serviceId, so the service code is looked up in `services`
 *   (null if that service is not in the list).
 */
export function buildTimeline({
  customer,
  contacts,
  services,
  dispatches,
}: TimelineInput): TimelineEvent[] {
  const codeByServiceId = new Map(services.map((s) => [s.id, s.code]));
  const events: TimelineEvent[] = [];

  events.push({
    kind: "customer_registered",
    id: `customer-${customer.id}`,
    occurredAt: customer.createdAt,
    customerName: customer.legalName,
  });

  for (const contact of contacts) {
    events.push({
      kind: "contact",
      id: `contact-${contact.id}`,
      occurredAt: contact.contactDate,
      channel: contact.channel,
      summary: contact.summary,
      detail: contact.detail,
    });
  }

  for (const service of services) {
    events.push({
      kind: "service_contracted",
      id: `service-${service.id}`,
      occurredAt: service.contractDate,
      serviceCode: service.code,
      serviceName: service.serviceName,
    });
  }

  for (const dispatch of dispatches) {
    if (dispatch.dispatchStatus !== "SENT") {
      continue;
    }
    const serviceCode = codeByServiceId.get(dispatch.serviceId) ?? null;

    events.push({
      kind: "dispatch_sent",
      id: `dispatch-${dispatch.id}`,
      occurredAt: dispatch.dispatchedAt,
      serviceCode,
      recipientEmail: dispatch.recipientEmail,
      documentNames: dispatch.sentDocuments.map((doc) => doc.fileName),
    });

    if (dispatch.firstAccessedAt !== null) {
      events.push({
        kind: "dispatch_viewed",
        id: `dispatch-viewed-${dispatch.id}`,
        occurredAt: dispatch.firstAccessedAt,
        serviceCode,
        recipientEmail: dispatch.recipientEmail,
      });
    }
  }

  return events.sort(compareNewestFirst);
}

function compareNewestFirst(a: TimelineEvent, b: TimelineEvent): number {
  const byTime = Date.parse(b.occurredAt) - Date.parse(a.occurredAt);
  if (byTime !== 0) {
    return byTime;
  }
  const byKind = KIND_RANK[b.kind] - KIND_RANK[a.kind];
  if (byKind !== 0) {
    return byKind;
  }
  // Same instant and same kind: id keeps the result deterministic whatever the input order.
  return b.id.localeCompare(a.id, undefined, { numeric: true });
}
