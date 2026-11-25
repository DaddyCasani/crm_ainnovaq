import { describe, expect, it } from "vitest";
import type { DeliverableStatus } from "@/lib/types";
import { availableMoves, canEditContent } from "./deliverable-moves";

const ALL_STATUSES: DeliverableStatus[] = [
  "PENDING_GENERATION",
  "IN_REVIEW",
  "SENT",
  "SIGNED",
];

const targets = (status: DeliverableStatus) => availableMoves(status).map((m) => m.to);

describe("availableMoves", () => {
  it("a pending deliverable can only go to review", () => {
    expect(targets("PENDING_GENERATION")).toEqual(["IN_REVIEW"]);
  });

  it("a deliverable in review can only go back to pending (review rejected)", () => {
    expect(targets("IN_REVIEW")).toEqual(["PENDING_GENERATION"]);
  });

  it("a sent deliverable can only be marked as signed", () => {
    expect(availableMoves("SENT")).toEqual([{ to: "SIGNED", label: "Marcar como firmado" }]);
  });

  it("a signed deliverable has no moves: SIGNED is terminal", () => {
    expect(availableMoves("SIGNED")).toEqual([]);
  });

  it("never offers SENT: only dispatching sets it", () => {
    for (const status of ALL_STATUSES) {
      expect(targets(status)).not.toContain("SENT");
    }
  });

  it("never offers the status the deliverable already has", () => {
    for (const status of ALL_STATUSES) {
      expect(targets(status)).not.toContain(status);
    }
  });

  it("content can be edited only before the file is sent", () => {
    expect(canEditContent("PENDING_GENERATION")).toBe(true);
    expect(canEditContent("IN_REVIEW")).toBe(true);
    expect(canEditContent("SENT")).toBe(false);
    expect(canEditContent("SIGNED")).toBe(false);
  });

  it("'Marcar como firmado' is offered only from SENT", () => {
    for (const status of ALL_STATUSES) {
      const hasSignLabel = availableMoves(status).some((m) => m.label === "Marcar como firmado");
      expect(hasSignLabel).toBe(status === "SENT");
    }
  });
});
