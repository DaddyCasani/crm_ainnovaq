import { describe, expect, it } from "vitest";
import {
  FILE_NAME_MAX,
  FILE_URL_MAX,
  hasErrors,
  isHttpUrl,
  validateDeliverableForm,
} from "./deliverable-form";

const valid = {
  type: "CAD_PLAN" as const,
  fileName: "plano.dwg",
  fileUrl: "https://drive.google.com/file/d/abc123/view",
};

describe("isHttpUrl", () => {
  it("accepts http and https links", () => {
    expect(isHttpUrl("https://drive.google.com/file/d/abc/view")).toBe(true);
    expect(isHttpUrl("http://localhost:8080/x")).toBe(true);
  });

  it("rejects other protocols and text that is not a URL", () => {
    expect(isHttpUrl("javascript:alert(1)")).toBe(false);
    expect(isHttpUrl("ftp://servidor/archivo")).toBe(false);
    expect(isHttpUrl("file:///etc/passwd")).toBe(false);
    expect(isHttpUrl("drive.google.com/file")).toBe(false);
    expect(isHttpUrl("hola")).toBe(false);
    expect(isHttpUrl("")).toBe(false);
  });
});

describe("validateDeliverableForm", () => {
  it("returns no errors for a valid form", () => {
    expect(hasErrors(validateDeliverableForm(valid))).toBe(false);
  });

  it("requires a file name (blank and whitespace-only count as empty)", () => {
    expect(validateDeliverableForm({ ...valid, fileName: "" }).fileName).toBeDefined();
    expect(validateDeliverableForm({ ...valid, fileName: "   " }).fileName).toBeDefined();
  });

  it("requires a link", () => {
    expect(validateDeliverableForm({ ...valid, fileUrl: "" }).fileUrl).toContain("Pega el link");
    expect(validateDeliverableForm({ ...valid, fileUrl: "  " }).fileUrl).toContain("Pega el link");
  });

  it("rejects a link that is not a web URL", () => {
    expect(validateDeliverableForm({ ...valid, fileUrl: "no soy un link" }).fileUrl).toContain(
      "no es válido"
    );
    expect(validateDeliverableForm({ ...valid, fileUrl: "javascript:alert(1)" }).fileUrl).toContain(
      "no es válido"
    );
  });

  it("ignores spaces around the link and the name", () => {
    const errors = validateDeliverableForm({
      ...valid,
      fileName: "  plano.dwg  ",
      fileUrl: "  https://drive.google.com/file/d/abc/view  ",
    });
    expect(hasErrors(errors)).toBe(false);
  });

  it("enforces the database column limits (255 / 500)", () => {
    expect(
      validateDeliverableForm({ ...valid, fileName: "a".repeat(FILE_NAME_MAX) }).fileName
    ).toBeUndefined();
    expect(
      validateDeliverableForm({ ...valid, fileName: "a".repeat(FILE_NAME_MAX + 1) }).fileName
    ).toContain("255");

    const base = "https://example.com/";
    expect(
      validateDeliverableForm({ ...valid, fileUrl: base + "a".repeat(FILE_URL_MAX - base.length) })
        .fileUrl
    ).toBeUndefined();
    expect(
      validateDeliverableForm({
        ...valid,
        fileUrl: base + "a".repeat(FILE_URL_MAX - base.length + 1),
      }).fileUrl
    ).toContain("500");
  });

  it("reports both fields at once", () => {
    const errors = validateDeliverableForm({ ...valid, fileName: "", fileUrl: "" });
    expect(Object.keys(errors).sort()).toEqual(["fileName", "fileUrl"]);
  });
});
