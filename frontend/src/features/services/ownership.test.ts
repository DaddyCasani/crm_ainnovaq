import { describe, expect, it } from "vitest";
import type { ContractedService } from "@/lib/types";
import {
  actionPermission,
  myPendingActions,
  nextActionLabel,
  serviceFileHref,
} from "./ownership";

function service(overrides: Partial<ContractedService> = {}): ContractedService {
  return {
    id: 1,
    customerId: 7,
    code: "SRV-2026-001",
    serviceName: "Test",
    contractDate: "2026-10-01T00:00:00Z",
    promisedDate: "2026-10-20",
    status: "IN_PROGRESS",
    takenByUserId: null,
    takenByEmail: null,
    createdAt: "2026-10-01T00:00:00Z",
    updatedAt: "2026-10-01T00:00:00Z",
    ...overrides,
  };
}

const employee = { email: "ana@x.com", role: "EMPLOYEE" };
const admin = { email: "boss@x.com", role: "ADMIN" };

describe("actionPermission", () => {
  it("nobody can act on a service without an owner, not even an admin", () => {
    expect(actionPermission(service(), employee).allowed).toBe(false);
    expect(actionPermission(service(), admin).allowed).toBe(false);
  });

  it("tells an admin they can also assign it, and an employee only to take it", () => {
    const forAdmin = actionPermission(service(), admin);
    const forEmployee = actionPermission(service(), employee);
    expect(forAdmin.allowed === false && forAdmin.reason).toContain("asígnalo");
    expect(forEmployee.allowed === false && forEmployee.reason).not.toContain("asígnalo");
  });

  it("the owner can act", () => {
    const mine = service({ takenByUserId: 3, takenByEmail: "ana@x.com" });
    expect(actionPermission(mine, employee)).toEqual({ allowed: true });
  });

  it("another employee cannot, and the reason names the owner", () => {
    const theirs = service({ takenByUserId: 4, takenByEmail: "luis@x.com" });
    const result = actionPermission(theirs, employee);
    expect(result.allowed).toBe(false);
    expect(result.allowed === false && result.reason).toContain("luis@x.com");
  });

  it("an admin can act on a service owned by someone else", () => {
    const theirs = service({ takenByUserId: 4, takenByEmail: "luis@x.com" });
    expect(actionPermission(theirs, admin)).toEqual({ allowed: true });
  });

  it("without a session nobody can act", () => {
    const theirs = service({ takenByUserId: 4, takenByEmail: "luis@x.com" });
    expect(actionPermission(theirs, null).allowed).toBe(false);
  });
});

describe("myPendingActions", () => {
  it("keeps only active services, most urgent promise first, ties by id", () => {
    const result = myPendingActions([
      service({ id: 3, promisedDate: "2026-10-15" }),
      service({ id: 1, promisedDate: "2026-10-10", status: "READY_FOR_DELIVERY" }),
      service({ id: 2, promisedDate: "2026-10-10" }),
      service({ id: 4, promisedDate: "2026-10-01", status: "DELIVERED" }),
      service({ id: 5, promisedDate: "2026-10-01", status: "CANCELLED" }),
    ]);
    expect(result.map((s) => s.id)).toEqual([1, 2, 3]);
  });

  it("does not mutate the list it receives", () => {
    const input = [service({ id: 2, promisedDate: "2026-10-20" }), service({ id: 1, promisedDate: "2026-10-01" })];
    myPendingActions(input);
    expect(input.map((s) => s.id)).toEqual([2, 1]);
  });
});

describe("nextActionLabel", () => {
  it("names the next step of each active status and nothing for finished ones", () => {
    expect(nextActionLabel("IN_PROGRESS")).toBe("Marcar listo");
    expect(nextActionLabel("READY_FOR_DELIVERY")).toBe("Despachar");
    expect(nextActionLabel("DELIVERED")).toBeNull();
    expect(nextActionLabel("CANCELLED")).toBeNull();
  });
});

describe("serviceFileHref", () => {
  it("points to the customer's file, Services tab, with the service selected", () => {
    expect(serviceFileHref({ id: 12, customerId: 7 })).toBe(
      "/clientes/7?tab=servicios&service=12"
    );
  });
});
