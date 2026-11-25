import { describe, expect, it } from "vitest";
import { deadlineLabel } from "./alert-format";

describe("deadlineLabel", () => {
  const today = "2026-10-08";

  it("flags a past date as overdue", () => {
    expect(deadlineLabel("2026-10-07", today)).toMatch(/^Vencido el .*2026/);
  });

  it("says 'Vence hoy' for today itself, not overdue", () => {
    expect(deadlineLabel("2026-10-08", today)).toBe("Vence hoy");
  });

  it("announces a future date", () => {
    expect(deadlineLabel("2026-10-09", today)).toMatch(/^Vence el .*2026/);
  });

  it("compares across month and year boundaries", () => {
    expect(deadlineLabel("2026-09-30", "2026-10-01")).toMatch(/^Vencido/);
    expect(deadlineLabel("2027-01-02", "2026-12-31")).toMatch(/^Vence el/);
  });
});
