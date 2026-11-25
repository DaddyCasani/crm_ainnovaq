import { describe, expect, it } from "vitest";
import type { ContractedService, ServiceStatus } from "@/lib/types";
import { buildPending } from "./pending";

const TODAY = "2026-10-08";

function service(
  id: number,
  promisedDate: string,
  options: { status?: ServiceStatus; taken?: boolean } = {}
): ContractedService {
  return {
    id,
    customerId: 100 + id,
    code: `SRV-${id}`,
    serviceName: `Servicio ${id}`,
    contractDate: "2026-01-01",
    promisedDate,
    status: options.status ?? "IN_PROGRESS",
    takenByUserId: options.taken ? 7 : null,
    takenByEmail: options.taken ? "a@b.com" : null,
    createdAt: "2026-01-01T00:00:00",
    updatedAt: "2026-01-01T00:00:00",
  };
}

const ready = (id: number, date: string, taken = false) =>
  service(id, date, { status: "READY_FOR_DELIVERY", taken });

function ids(result: ReturnType<typeof buildPending>): number[] {
  return result.map((item) => item.service.id);
}

describe("buildPending", () => {
  it("returns nothing when there is nothing to do", () => {
    expect(buildPending({ atRisk: [], ready: [], today: TODAY })).toEqual([]);
  });

  it("orders overdue, then due soon, then only-unassigned", () => {
    const result = buildPending({
      atRisk: [service(1, "2026-10-10"), service(2, "2026-10-06")],
      ready: [ready(3, "2026-12-01")],
      today: TODAY,
    });
    expect(ids(result)).toEqual([2, 1, 3]);
    expect(result.map((item) => item.reasons)).toEqual([
      ["overdue"],
      ["due-soon"],
      ["unassigned"],
    ]);
  });

  it("puts the closest promise date first inside a group", () => {
    const result = buildPending({
      atRisk: [service(1, "2026-10-05"), service(2, "2026-10-01"), service(3, "2026-10-03")],
      ready: [],
      today: TODAY,
    });
    expect(ids(result)).toEqual([2, 3, 1]);
  });

  it("breaks date ties by id so the order does not jump between refreshes", () => {
    const result = buildPending({
      atRisk: [service(9, "2026-10-10"), service(4, "2026-10-10")],
      ready: [],
      today: TODAY,
    });
    expect(ids(result)).toEqual([4, 9]);
  });

  it("shows a service once, with both reasons, when it is at risk AND unassigned", () => {
    const both = ready(5, "2026-10-09");
    const result = buildPending({ atRisk: [both], ready: [both], today: TODAY });
    expect(result).toHaveLength(1);
    expect(result[0].reasons).toEqual(["due-soon", "unassigned"]);
  });

  it("ranks an overdue unassigned service as overdue, above a due-soon one", () => {
    const result = buildPending({
      atRisk: [service(1, "2026-10-09"), ready(2, "2026-10-01")],
      ready: [ready(2, "2026-10-01")],
      today: TODAY,
    });
    expect(ids(result)).toEqual([2, 1]);
    expect(result[0].reasons).toEqual(["overdue", "unassigned"]);
  });

  it("does not call a service due today overdue", () => {
    const result = buildPending({ atRisk: [service(1, TODAY)], ready: [], today: TODAY });
    expect(result[0].reasons).toEqual(["due-soon"]);
  });

  it("leaves out a taken ready service that is not at risk", () => {
    const result = buildPending({
      atRisk: [],
      ready: [ready(1, "2026-12-01", true), ready(2, "2026-12-02", false)],
      today: TODAY,
    });
    expect(ids(result)).toEqual([2]);
  });

  it("keeps a taken service that is at risk (the deadline is the problem, not the owner)", () => {
    const result = buildPending({
      atRisk: [ready(1, "2026-10-09", true)],
      ready: [],
      today: TODAY,
    });
    expect(result[0].reasons).toEqual(["due-soon"]);
  });

  it("still marks overdue by date when the at-risk list failed to load", () => {
    const result = buildPending({ atRisk: [], ready: [ready(1, "2026-10-01")], today: TODAY });
    expect(result[0].reasons).toEqual(["overdue", "unassigned"]);
  });

  it("does not modify the lists it receives", () => {
    const atRisk = [service(2, "2026-10-09"), service(1, "2026-10-01")];
    const snapshot = atRisk.map((item) => item.id);
    buildPending({ atRisk, ready: [], today: TODAY });
    expect(atRisk.map((item) => item.id)).toEqual(snapshot);
  });
});
