import { describe, expect, it } from "vitest";
import {
  parseCommitment,
  formatRelativeTime,
  toLocalDatetimeInput,
} from "./contact-history-tab";

describe("parseCommitment", () => {
  it("returns empty structure for null or empty input", () => {
    expect(parseCommitment(null)).toEqual({ cleanDetail: "", commitment: null });
    expect(parseCommitment("")).toEqual({ cleanDetail: "", commitment: null });
  });

  it("returns detail unchanged when there is no commitment marker", () => {
    const raw = "Se coordinó el envío de planos para revisión.";
    expect(parseCommitment(raw)).toEqual({
      cleanDetail: raw,
      commitment: null,
    });
  });

  it("extracts commitment with deadline correctly", () => {
    const raw =
      "Reunión técnica.\n\n📌 Compromiso: Entregar observaciones levantadas (Fecha límite: 2026-10-25)";
    const res = parseCommitment(raw);
    expect(res.cleanDetail).toBe("Reunión técnica.");
    expect(res.commitment).toEqual({
      text: "Entregar observaciones levantadas",
      date: "2026-10-25",
    });
  });

  it("extracts commitment without deadline date", () => {
    const raw = "Llamada telefónica.\n📌 Compromiso: Enviar voucher por WhatsApp";
    const res = parseCommitment(raw);
    expect(res.cleanDetail).toBe("Llamada telefónica.");
    expect(res.commitment).toEqual({
      text: "Enviar voucher por WhatsApp",
      date: undefined,
    });
  });

  it("handles multi-line text before commitment", () => {
    const raw =
      "Línea 1 con detalles\nLínea 2 con observaciones\n\n📌 Compromiso: Llamar a la notaría (Fecha límite: 2026-11-01)";
    const res = parseCommitment(raw);
    expect(res.cleanDetail).toBe("Línea 1 con detalles\nLínea 2 con observaciones");
    expect(res.commitment).toEqual({
      text: "Llamar a la notaría",
      date: "2026-11-01",
    });
  });
});

describe("formatRelativeTime", () => {
  const baseNow = new Date("2026-10-20T12:00:00Z");

  it("formats today as 'Hoy a las ...'", () => {
    const dateStr = "2026-10-20T09:30:00Z";
    const res = formatRelativeTime(dateStr, baseNow);
    expect(res).toContain("Hoy a las");
  });

  it("formats yesterday as 'Ayer a las ...'", () => {
    const dateStr = "2026-10-19T10:00:00Z";
    const res = formatRelativeTime(dateStr, baseNow);
    expect(res).toContain("Ayer a las");
  });

  it("formats past days within a week", () => {
    const dateStr = "2026-10-16T12:00:00Z";
    const res = formatRelativeTime(dateStr, baseNow);
    expect(res).toBe("Hace 4 días");
  });

  it("formats past weeks within a month", () => {
    const dateStr = "2026-10-01T12:00:00Z";
    const res = formatRelativeTime(dateStr, baseNow);
    expect(res).toBe("Hace 2 sem.");
  });
});

describe("toLocalDatetimeInput", () => {
  it("formats a given ISO string into YYYY-MM-DDTHH:mm format", () => {
    const iso = "2026-10-20T15:45:00.000Z";
    const result = toLocalDatetimeInput(iso);
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });
});
