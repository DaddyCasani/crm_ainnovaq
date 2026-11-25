import { describe, expect, it } from "vitest";
import { parseActive, parseServiceStatus } from "./url-filters";

describe("parseServiceStatus", () => {
  it.each(["IN_PROGRESS", "READY_FOR_DELIVERY", "DELIVERED", "CANCELLED"] as const)(
    "accepts %s",
    (status) => {
      expect(parseServiceStatus(status)).toBe(status);
    }
  );

  it("ignores values that are not a status", () => {
    expect(parseServiceStatus("hola")).toBeUndefined();
    expect(parseServiceStatus("")).toBeUndefined();
    expect(parseServiceStatus(undefined)).toBeUndefined();
  });

  it("is case sensitive, like the API", () => {
    expect(parseServiceStatus("in_progress")).toBeUndefined();
  });

  it("ignores a repeated key instead of guessing which one wins", () => {
    expect(parseServiceStatus(["IN_PROGRESS", "DELIVERED"])).toBeUndefined();
    expect(parseServiceStatus(["IN_PROGRESS"])).toBeUndefined();
  });
});

describe("parseActive", () => {
  it("reads true and false", () => {
    expect(parseActive("true")).toBe(true);
    expect(parseActive("false")).toBe(false);
  });

  it("ignores anything else", () => {
    expect(parseActive("TRUE")).toBeUndefined();
    expect(parseActive("1")).toBeUndefined();
    expect(parseActive("")).toBeUndefined();
    expect(parseActive(undefined)).toBeUndefined();
    expect(parseActive(["true"])).toBeUndefined();
  });
});
