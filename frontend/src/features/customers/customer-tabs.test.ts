import { describe, expect, it } from "vitest";
import { parseCustomerTab, parseServiceParam } from "./customer-tabs";

describe("parseCustomerTab", () => {
  it("accepts every real tab", () => {
    for (const tab of ["servicios", "timeline", "historial"] as const) {
      expect(parseCustomerTab(tab)).toBe(tab);
    }
  });

  it("falls back to the first tab for anything else", () => {
    expect(parseCustomerTab(null)).toBe("servicios");
    expect(parseCustomerTab("")).toBe("servicios");
    expect(parseCustomerTab("Servicios")).toBe("servicios");
    expect(parseCustomerTab("otra")).toBe("servicios");
  });
});

describe("parseServiceParam", () => {
  it("accepts positive integers only", () => {
    expect(parseServiceParam("12")).toBe(12);
    expect(parseServiceParam(null)).toBeNull();
    expect(parseServiceParam("0")).toBeNull();
    expect(parseServiceParam("-3")).toBeNull();
    expect(parseServiceParam("1.5")).toBeNull();
    expect(parseServiceParam("12abc")).toBeNull();
    expect(parseServiceParam("")).toBeNull();
  });
});
