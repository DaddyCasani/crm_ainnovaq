import { describe, expect, it } from "vitest";
import { DRIVE_FOLDER_URL_MAX, validateDriveFolderUrl } from "./dispatch-form";

describe("validateDriveFolderUrl", () => {
  it("treats an empty value as valid (the field is optional)", () => {
    expect(validateDriveFolderUrl("")).toBeUndefined();
    expect(validateDriveFolderUrl("   ")).toBeUndefined();
  });

  it("accepts a Drive folder link", () => {
    expect(
      validateDriveFolderUrl("https://drive.google.com/drive/folders/1AbCdEfG")
    ).toBeUndefined();
  });

  it("ignores spaces around the link", () => {
    expect(
      validateDriveFolderUrl("  https://drive.google.com/drive/folders/1AbCdEfG  ")
    ).toBeUndefined();
  });

  it("rejects text that is not a web link", () => {
    expect(validateDriveFolderUrl("mi carpeta")).toContain("no es válido");
    expect(validateDriveFolderUrl("drive.google.com/drive/folders/1")).toContain("no es válido");
  });

  it("rejects schemes that must never become a redirect target", () => {
    expect(validateDriveFolderUrl("javascript:alert(1)")).toContain("no es válido");
    expect(validateDriveFolderUrl("file:///etc/passwd")).toContain("no es válido");
    expect(validateDriveFolderUrl("ftp://servidor/carpeta")).toContain("no es válido");
  });

  it("enforces the 500-character column limit", () => {
    const base = "https://example.com/";
    const atLimit = base + "a".repeat(DRIVE_FOLDER_URL_MAX - base.length);
    expect(validateDriveFolderUrl(atLimit)).toBeUndefined();
    expect(validateDriveFolderUrl(atLimit + "a")).toContain("500");
  });
});
