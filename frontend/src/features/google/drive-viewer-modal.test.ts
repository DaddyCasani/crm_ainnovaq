import { describe, expect, it } from "vitest";
import {
  extractDriveFileId,
  extractDriveFolderId,
  getDriveEmbedUrl,
} from "./drive-viewer-modal";

describe("extractDriveFileId", () => {
  it("extracts ID from standard Google Drive file URL", () => {
    expect(
      extractDriveFileId("https://drive.google.com/file/d/1ab-P660Fb5AEKEJ1GXR8N-ltvhOF1974/view")
    ).toBe("1ab-P660Fb5AEKEJ1GXR8N-ltvhOF1974");
  });

  it("extracts ID from Google Docs document URL (Word documents in Drive)", () => {
    expect(
      extractDriveFileId(
        "https://docs.google.com/document/d/1ab-P660Fb5AEKEJ1GXR8N-ltvhOF1974/edit?usp=drivesdk&ouid=107680357346573242392&rtpof=true&sd=true"
      )
    ).toBe("1ab-P660Fb5AEKEJ1GXR8N-ltvhOF1974");
  });

  it("extracts ID from Google Sheets spreadsheet URL", () => {
    expect(
      extractDriveFileId("https://docs.google.com/spreadsheets/d/sheet_123_xyz/edit#gid=0")
    ).toBe("sheet_123_xyz");
  });

  it("extracts ID from Google Slides presentation URL", () => {
    expect(
      extractDriveFileId("https://docs.google.com/presentation/d/pres-456-abc/edit")
    ).toBe("pres-456-abc");
  });

  it("extracts ID from open?id= URL", () => {
    expect(extractDriveFileId("https://drive.google.com/open?id=file_id_789")).toBe(
      "file_id_789"
    );
  });

  it("returns null for empty or invalid non-drive URLs", () => {
    expect(extractDriveFileId("")).toBeNull();
    expect(extractDriveFileId("https://example.com/file.pdf")).toBeNull();
  });
});

describe("extractDriveFolderId", () => {
  it("extracts folder ID from folders/ URL", () => {
    expect(
      extractDriveFolderId("https://drive.google.com/drive/folders/1WNlYdG6lltOgtAk7gp56jf4ns_DkSnZO")
    ).toBe("1WNlYdG6lltOgtAk7gp56jf4ns_DkSnZO");
  });

  it("extracts folder ID from query param id=", () => {
    expect(
      extractDriveFolderId("https://drive.google.com/embeddedfolderview?id=folder_999#grid")
    ).toBe("folder_999");
  });
});

describe("getDriveEmbedUrl", () => {
  it("generates preview embed URL for standard Google Drive files", () => {
    const url = "https://drive.google.com/file/d/1ab-P660Fb5AEKEJ1GXR8N-ltvhOF1974/view";
    expect(getDriveEmbedUrl(url, "file")).toBe(
      "https://drive.google.com/file/d/1ab-P660Fb5AEKEJ1GXR8N-ltvhOF1974/preview"
    );
  });

  it("generates preview embed URL for Google Docs / Word files in Drive", () => {
    const url =
      "https://docs.google.com/document/d/1ab-P660Fb5AEKEJ1GXR8N-ltvhOF1974/edit?usp=drivesdk";
    expect(getDriveEmbedUrl(url, "file")).toBe(
      "https://drive.google.com/file/d/1ab-P660Fb5AEKEJ1GXR8N-ltvhOF1974/preview"
    );
  });

  it("generates preview embed URL for Google Sheets / Excel files in Drive", () => {
    const url = "https://docs.google.com/spreadsheets/d/sheet_123/edit";
    expect(getDriveEmbedUrl(url, "file")).toBe(
      "https://drive.google.com/file/d/sheet_123/preview"
    );
  });

  it("generates preview embed URL for Google Slides in Drive", () => {
    const url = "https://docs.google.com/presentation/d/slide_456/edit";
    expect(getDriveEmbedUrl(url, "file")).toBe(
      "https://drive.google.com/file/d/slide_456/preview"
    );
  });

  it("generates embedded folder view URL for folders", () => {
    const url = "https://drive.google.com/drive/folders/1WNlYdG6lltOgtAk7gp56jf4ns_DkSnZO";
    expect(getDriveEmbedUrl(url, "folder")).toBe(
      "https://drive.google.com/embeddedfolderview?id=1WNlYdG6lltOgtAk7gp56jf4ns_DkSnZO#list"
    );
  });

  it("supports local relative uploads", () => {
    expect(getDriveEmbedUrl("/uploads/expedientes/7/foto.png", "file")).toBe(
      "/uploads/expedientes/7/foto.png"
    );
  });
});
