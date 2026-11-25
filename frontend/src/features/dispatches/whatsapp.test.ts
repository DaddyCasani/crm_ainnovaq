import { describe, expect, it } from "vitest";
import {
  buildTrackingLink,
  buildWhatsAppMessage,
  buildWhatsAppUrl,
  isValidPeruPhone,
  normalizePeruPhone,
  trackingBaseUrlProblem,
  whatsappShareStatus,
} from "./whatsapp";

const TOKEN = "9e4089b7-c9aa-4acb-8f7b-b97109ac640e";

describe("normalizePeruPhone", () => {
  it("adds the 51 prefix to a bare 9-digit number", () => {
    expect(normalizePeruPhone("999111222")).toBe("51999111222");
  });

  it("drops spaces, dashes, dots and parentheses", () => {
    expect(normalizePeruPhone("999 111 222")).toBe("51999111222");
    expect(normalizePeruPhone("999-111-222")).toBe("51999111222");
    expect(normalizePeruPhone("(999) 111.222")).toBe("51999111222");
  });

  it("does not add the prefix twice", () => {
    expect(normalizePeruPhone("51999111222")).toBe("51999111222");
    expect(normalizePeruPhone("+51 999 111 222")).toBe("51999111222");
    expect(normalizePeruPhone("+51-999-111-222")).toBe("51999111222");
  });

  it("treats a 9-digit number that merely starts with 51 as a bare number, not as prefixed", () => {
    // Only a number LONGER than 9 digits can already carry the country code.
    expect(normalizePeruPhone("512345678")).toBe("51512345678");
  });

  it("removes the international 00 prefix and a leading trunk 0", () => {
    expect(normalizePeruPhone("0051 999 111 222")).toBe("51999111222");
    expect(normalizePeruPhone("0999111222")).toBe("51999111222");
  });

  it("returns an empty string when there is nothing usable", () => {
    expect(normalizePeruPhone("")).toBe("");
    expect(normalizePeruPhone("   ")).toBe("");
    expect(normalizePeruPhone(null)).toBe("");
    expect(normalizePeruPhone(undefined)).toBe("");
    expect(normalizePeruPhone("sin teléfono")).toBe("");
  });

  it("still returns something for a bad number (validity is a separate question)", () => {
    expect(normalizePeruPhone("01 234 5678")).toBe("5112345678"); // Lima landline
    expect(normalizePeruPhone("99911122")).toBe("5199911122"); // 8 digits
  });
});

describe("isValidPeruPhone", () => {
  it("accepts 51 + 9 digits", () => {
    expect(isValidPeruPhone("51999111222")).toBe(true);
  });

  it("rejects too short, too long, landlines and empty", () => {
    expect(isValidPeruPhone("5199911122")).toBe(false);
    expect(isValidPeruPhone("519991112222")).toBe(false);
    expect(isValidPeruPhone("5112345678")).toBe(false);
    expect(isValidPeruPhone("")).toBe(false);
    expect(isValidPeruPhone("999111222")).toBe(false);
  });

  it("rejects letters and symbols", () => {
    expect(isValidPeruPhone("51999abc222")).toBe(false);
    expect(isValidPeruPhone("+51999111222")).toBe(false);
  });
});

describe("buildTrackingLink", () => {
  it("joins the base URL and the token with /r/", () => {
    expect(buildTrackingLink("https://crm.ainnovaq.pe", TOKEN)).toBe(
      `https://crm.ainnovaq.pe/r/${TOKEN}`
    );
  });

  it("does not double the slash when the base ends with one (or several)", () => {
    expect(buildTrackingLink("https://crm.ainnovaq.pe/", TOKEN)).toBe(
      `https://crm.ainnovaq.pe/r/${TOKEN}`
    );
    expect(buildTrackingLink("https://crm.ainnovaq.pe///", TOKEN)).toBe(
      `https://crm.ainnovaq.pe/r/${TOKEN}`
    );
  });

  it("ignores spaces around the base URL", () => {
    expect(buildTrackingLink("  http://localhost:8080  ", TOKEN)).toBe(
      `http://localhost:8080/r/${TOKEN}`
    );
  });
});

describe("trackingBaseUrlProblem", () => {
  it("reports a missing configuration (no invented default)", () => {
    expect(trackingBaseUrlProblem(undefined, "crm.ainnovaq.pe")).toBe("missing");
    expect(trackingBaseUrlProblem("", "crm.ainnovaq.pe")).toBe("missing");
    expect(trackingBaseUrlProblem("   ", "crm.ainnovaq.pe")).toBe("missing");
  });

  it("reports a value that is not an http(s) URL", () => {
    expect(trackingBaseUrlProblem("crm.ainnovaq.pe", "crm.ainnovaq.pe")).toBe("invalid");
    expect(trackingBaseUrlProblem("ftp://crm.ainnovaq.pe", "crm.ainnovaq.pe")).toBe("invalid");
  });

  it("flags a localhost base when the CRM is served from a real domain", () => {
    expect(trackingBaseUrlProblem("http://localhost:8080", "crm.ainnovaq.pe")).toBe("localhost");
    expect(trackingBaseUrlProblem("http://127.0.0.1:8080", "crm.ainnovaq.pe")).toBe("localhost");
    expect(trackingBaseUrlProblem("http://[::1]:8080", "crm.ainnovaq.pe")).toBe("localhost");
  });

  it("allows localhost while developing on localhost", () => {
    expect(trackingBaseUrlProblem("http://localhost:8080", "localhost")).toBeNull();
    expect(trackingBaseUrlProblem("http://localhost:8080", "127.0.0.1")).toBeNull();
  });

  it("accepts a real public URL", () => {
    expect(trackingBaseUrlProblem("https://api.ainnovaq.pe", "crm.ainnovaq.pe")).toBeNull();
  });
});

describe("whatsappShareStatus", () => {
  const folder = "https://drive.google.com/drive/folders/1abc";

  it("allows sharing when there is a folder and the base URL is fine", () => {
    expect(whatsappShareStatus({ driveFolderUrl: folder, baseProblem: null })).toEqual({
      canShare: true,
    });
  });

  it("refuses when the dispatch has no Drive folder (the tracking link would be a 404)", () => {
    for (const driveFolderUrl of [null, undefined, "", "   "]) {
      const status = whatsappShareStatus({ driveFolderUrl, baseProblem: null });
      expect(status.canShare).toBe(false);
      expect(!status.canShare && status.reason).toContain("no tiene carpeta de Drive");
    }
  });

  it("refuses on any base URL problem, with a reason for each", () => {
    const reasons = (["missing", "invalid", "localhost"] as const).map((baseProblem) => {
      const status = whatsappShareStatus({ driveFolderUrl: folder, baseProblem });
      expect(status.canShare).toBe(false);
      return !status.canShare ? status.reason : "";
    });
    expect(new Set(reasons).size).toBe(3);
    expect(reasons[2]).toContain("localhost");
  });

  it("reports the configuration problem before the missing folder", () => {
    const status = whatsappShareStatus({ driveFolderUrl: null, baseProblem: "localhost" });
    expect(!status.canShare && status.reason).toContain("localhost");
  });
});

describe("buildWhatsAppMessage", () => {
  it("mentions the service and carries the tracking link", () => {
    const link = buildTrackingLink("https://api.ainnovaq.pe", TOKEN);
    const message = buildWhatsAppMessage({ serviceCode: "SRV-2026-038", trackingLink: link });
    expect(message).toContain("SRV-2026-038");
    expect(message).toContain(link);
    expect(message).toContain(`/r/${TOKEN}`);
  });

  it("never contains a Drive link when it is given the tracking link", () => {
    const link = buildTrackingLink("https://api.ainnovaq.pe", TOKEN);
    const message = buildWhatsAppMessage({ serviceCode: "SRV-2026-038", trackingLink: link });
    expect(message).not.toContain("drive.google.com");
  });
});

describe("buildWhatsAppUrl", () => {
  const message = "Hola, aquí está tu enlace: https://api.ainnovaq.pe/r/abc?x=1&y=2 #listo";

  it("opens the chat of a valid number", () => {
    const url = buildWhatsAppUrl({ phone: "999 111 222", message });
    expect(url.startsWith("https://wa.me/51999111222?text=")).toBe(true);
  });

  it("encodes the message with encodeURIComponent (round-trips and has no raw unsafe characters)", () => {
    const url = buildWhatsAppUrl({ phone: "999111222", message });
    const encoded = url.split("?text=")[1];
    expect(encoded).toBe(encodeURIComponent(message));
    expect(decodeURIComponent(encoded)).toBe(message);
    expect(encoded).not.toMatch(/[ &#?]/);
  });

  it("keeps accents and line breaks intact once decoded", () => {
    const multiline = "Línea 1\nLínea 2 ñandú";
    const url = buildWhatsAppUrl({ phone: "999111222", message: multiline });
    expect(decodeURIComponent(url.split("?text=")[1])).toBe(multiline);
    expect(url).not.toContain("\n");
  });

  it("falls back to wa.me WITHOUT a number when the phone is not valid", () => {
    for (const phone of ["01 234 5678", "99911122", "abc", "", null, undefined]) {
      const url = buildWhatsAppUrl({ phone, message });
      expect(url.startsWith("https://wa.me/?text=")).toBe(true);
    }
  });
});
