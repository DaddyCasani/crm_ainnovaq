import { describe, expect, it } from "vitest";
import type {
  ContactHistory,
  ContractedService,
  Customer,
  Dispatch,
} from "@/lib/types";
import { buildTimeline, type TimelineInput } from "./build-timeline";

// --- Helpers: valid objects where each test overrides only what it cares about. ---

function customer(overrides: Partial<Customer> = {}): Customer {
  return {
    id: 1,
    documentType: "RUC",
    documentNumber: "20123456789",
    legalName: "Constructora Los Andes SAC",
    phone: null,
    primaryEmail: null,
    address: null,
    district: null,
    originChannel: "WEB",
    active: true,
    whatsapp: null,
    projectType: null,
    referredBy: null,
    notes: null,
    photoUrl: null,
    createdAt: "2026-09-01T10:00:00Z",
    updatedAt: "2026-09-01T10:00:00Z",
    ...overrides,
  };
}

function contact(overrides: Partial<ContactHistory> = {}): ContactHistory {
  return {
    id: 1,
    customerId: 1,
    channel: "PHONE_CALL",
    summary: "Llamada de seguimiento",
    detail: null,
    contactDate: "2026-09-05T10:00:00Z",
    createdAt: "2026-09-05T10:00:00Z",
    ...overrides,
  };
}

function service(overrides: Partial<ContractedService> = {}): ContractedService {
  return {
    id: 1,
    customerId: 1,
    code: "SRV-001",
    serviceName: "Plano de distribución",
    contractDate: "2026-09-03T10:00:00Z",
    promisedDate: "2026-09-20T10:00:00Z",
    status: "IN_PROGRESS",
    takenByUserId: null,
    takenByEmail: null,
    createdAt: "2026-09-03T10:00:00Z",
    updatedAt: "2026-09-03T10:00:00Z",
    ...overrides,
  };
}

function dispatch(overrides: Partial<Dispatch> = {}): Dispatch {
  return {
    id: 1,
    serviceId: 1,
    recipientEmail: "cliente@prueba.com",
    subject: "Entrega de documentos",
    driveFolderUrl: null,
    sentDocuments: [{ deliverableId: 10, fileName: "plano.pdf" }],
    dispatchStatus: "SENT",
    dispatchedBy: "admin@ainnovaq.com",
    dispatchedAt: "2026-09-10T10:00:00Z",
    trackingToken: "9e4089b7-c9aa-4acb-8f7b-b97109ac640e",
    firstAccessedAt: null,
    responseDeadlineDate: null,
    responseReceivedAt: null,
    ...overrides,
  };
}

function input(overrides: Partial<TimelineInput> = {}): TimelineInput {
  return { customer: customer(), contacts: [], services: [], dispatches: [], ...overrides };
}

const kinds = (events: ReturnType<typeof buildTimeline>) => events.map((e) => e.kind);

// --- Tests ---

describe("buildTimeline", () => {
  it("a customer with no activity still has the 'registered' event", () => {
    const events = buildTimeline(input());

    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      kind: "customer_registered",
      customerName: "Constructora Los Andes SAC",
      occurredAt: "2026-09-01T10:00:00Z",
    });
  });

  it("mixes every event type into one list, newest first", () => {
    const events = buildTimeline(
      input({
        contacts: [contact({ id: 1, contactDate: "2026-09-05T10:00:00Z" })],
        services: [service({ id: 1, contractDate: "2026-09-03T10:00:00Z" })],
        dispatches: [
          dispatch({
            id: 1,
            dispatchedAt: "2026-09-10T10:00:00Z",
            firstAccessedAt: "2026-09-12T10:00:00Z",
          }),
        ],
      })
    );

    expect(kinds(events)).toEqual([
      "dispatch_viewed", // 12 sep
      "dispatch_sent", //   10 sep
      "contact", //          5 sep
      "service_contracted", // 3 sep
      "customer_registered", // 1 sep
    ]);
  });

  it("does not depend on the order the arrays arrive in", () => {
    const contacts = [
      contact({ id: 1, contactDate: "2026-09-05T10:00:00Z" }),
      contact({ id: 2, contactDate: "2026-09-07T10:00:00Z" }),
      contact({ id: 3, contactDate: "2026-09-06T10:00:00Z" }),
    ];

    const forward = buildTimeline(input({ contacts }));
    const reversed = buildTimeline(input({ contacts: [...contacts].reverse() }));

    expect(reversed).toEqual(forward);
    expect(forward.map((e) => e.id).slice(0, 3)).toEqual([
      "contact-2",
      "contact-3",
      "contact-1",
    ]);
  });

  describe("dispatches", () => {
    it("a dispatch the client never opened produces only the 'sent' event", () => {
      const events = buildTimeline(
        input({ dispatches: [dispatch({ firstAccessedAt: null })] })
      );

      expect(kinds(events)).toContain("dispatch_sent");
      expect(kinds(events)).not.toContain("dispatch_viewed");
    });

    it("an opened dispatch produces 'sent' and 'viewed', each at its own time", () => {
      const events = buildTimeline(
        input({
          dispatches: [
            dispatch({
              id: 7,
              dispatchedAt: "2026-09-10T10:00:00Z",
              firstAccessedAt: "2026-09-11T08:30:00Z",
            }),
          ],
        })
      );

      expect(events.find((e) => e.id === "dispatch-7")?.occurredAt).toBe(
        "2026-09-10T10:00:00Z"
      );
      expect(events.find((e) => e.id === "dispatch-viewed-7")?.occurredAt).toBe(
        "2026-09-11T08:30:00Z"
      );
    });

    it("lists the file names and the recipient of the dispatch", () => {
      const events = buildTimeline(
        input({
          dispatches: [
            dispatch({
              recipientEmail: "sunarp@prueba.com",
              sentDocuments: [
                { deliverableId: 1, fileName: "plano.pdf" },
                { deliverableId: 2, fileName: "memoria.pdf" },
              ],
            }),
          ],
        })
      );

      expect(events.find((e) => e.kind === "dispatch_sent")).toMatchObject({
        recipientEmail: "sunarp@prueba.com",
        documentNames: ["plano.pdf", "memoria.pdf"],
      });
    });

    it("takes the service code from the services list, or null if unknown", () => {
      const events = buildTimeline(
        input({
          services: [service({ id: 5, code: "SRV-005" })],
          dispatches: [
            dispatch({ id: 1, serviceId: 5 }),
            dispatch({ id: 2, serviceId: 999 }),
          ],
        })
      );

      expect(events.find((e) => e.id === "dispatch-1")).toMatchObject({
        serviceCode: "SRV-005",
      });
      expect(events.find((e) => e.id === "dispatch-2")).toMatchObject({
        serviceCode: null,
      });
    });

    it("ignores a FAILED dispatch: it never reached the client", () => {
      const events = buildTimeline(
        input({
          dispatches: [
            dispatch({
              dispatchStatus: "FAILED",
              firstAccessedAt: "2026-09-11T08:30:00Z",
            }),
          ],
        })
      );

      expect(kinds(events)).toEqual(["customer_registered"]);
    });
  });

  describe("same instant", () => {
    const instant = "2026-09-10T10:00:00Z";

    it("shows the later step of the story first (seen > sent > contact > service)", () => {
      const events = buildTimeline(
        input({
          customer: customer({ createdAt: "2026-01-01T00:00:00Z" }),
          contacts: [contact({ contactDate: instant })],
          services: [service({ contractDate: instant })],
          dispatches: [dispatch({ dispatchedAt: instant, firstAccessedAt: instant })],
        })
      );

      expect(kinds(events)).toEqual([
        "dispatch_viewed",
        "dispatch_sent",
        "contact",
        "service_contracted",
        "customer_registered",
      ]);
    });

    it("falls back to the id so the order is always the same", () => {
      const a = contact({ id: 2, contactDate: instant });
      const b = contact({ id: 10, contactDate: instant });

      const forward = buildTimeline(input({ contacts: [a, b] }));
      const reversed = buildTimeline(input({ contacts: [b, a] }));

      expect(reversed).toEqual(forward);
      // numeric comparison: 10 is newer than 2 (a text comparison would put "contact-2" first)
      expect(forward.slice(0, 2).map((e) => e.id)).toEqual(["contact-10", "contact-2"]);
    });
  });

  it("produces unique ids (they are used as React keys)", () => {
    const events = buildTimeline(
      input({
        contacts: [contact({ id: 1 }), contact({ id: 2 })],
        services: [service({ id: 1 }), service({ id: 2 })],
        dispatches: [
          dispatch({ id: 1, firstAccessedAt: "2026-09-11T10:00:00Z" }),
          dispatch({ id: 2, firstAccessedAt: "2026-09-12T10:00:00Z" }),
        ],
      })
    );

    expect(new Set(events.map((e) => e.id)).size).toBe(events.length);
  });

  it("does not modify the arrays it receives", () => {
    const contacts = [
      contact({ id: 1, contactDate: "2026-09-05T10:00:00Z" }),
      contact({ id: 2, contactDate: "2026-09-07T10:00:00Z" }),
    ];
    const snapshot = structuredClone(contacts);

    buildTimeline(input({ contacts }));

    expect(contacts).toEqual(snapshot);
  });
});
