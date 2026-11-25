import { describe, expect, it } from "vitest";
import {
  DRIVE_PICKER_MESSAGES,
  DRIVE_SCOPE,
  TOKEN_SAFETY_MARGIN_MS,
  failureForRenewal,
  failureFromOAuthError,
  failureFromTokenError,
  isCancellation,
  isTokenUsable,
  tokenExpiresAt,
} from "./drive-picker-errors";

describe("DRIVE_SCOPE", () => {
  it("is the minimum scope (drive.file), never one that reads the whole Drive", () => {
    expect(DRIVE_SCOPE).toBe("https://www.googleapis.com/auth/drive.file");
    expect(DRIVE_SCOPE).not.toContain("readonly");
  });
});

describe("failureFromTokenError", () => {
  it("maps a blocked popup", () => {
    expect(failureFromTokenError("popup_failed_to_open")).toBe("popup_blocked");
  });

  it("maps a closed popup to a cancellation", () => {
    expect(failureFromTokenError("popup_closed")).toBe("cancelled");
  });

  it("maps anything else (or nothing) to unknown", () => {
    expect(failureFromTokenError("unknown")).toBe("unknown");
    expect(failureFromTokenError(undefined)).toBe("unknown");
    expect(failureFromTokenError("algo_raro")).toBe("unknown");
  });
});

describe("failureFromOAuthError", () => {
  it("maps access_denied", () => {
    expect(failureFromOAuthError("access_denied")).toBe("access_denied");
  });

  it("maps other OAuth errors to unknown", () => {
    expect(failureFromOAuthError("invalid_request")).toBe("unknown");
    expect(failureFromOAuthError(undefined)).toBe("unknown");
  });
});

describe("failureForRenewal", () => {
  it("explains a generic failure as an expired session when we were renewing", () => {
    expect(failureForRenewal("unknown", true)).toBe("token_expired");
  });

  it("keeps the generic failure when there was no previous token", () => {
    expect(failureForRenewal("unknown", false)).toBe("unknown");
  });

  it("never hides a real cancellation, denial or blocked popup", () => {
    expect(failureForRenewal("cancelled", true)).toBe("cancelled");
    expect(failureForRenewal("access_denied", true)).toBe("access_denied");
    expect(failureForRenewal("popup_blocked", true)).toBe("popup_blocked");
  });
});

describe("isTokenUsable", () => {
  const now = 1_000_000;

  it("is false when there is no token", () => {
    expect(isTokenUsable(null, now)).toBe(false);
  });

  it("is true while the token has more than the safety margin left", () => {
    const token = { value: "t", expiresAt: now + TOKEN_SAFETY_MARGIN_MS + 1 };
    expect(isTokenUsable(token, now)).toBe(true);
  });

  it("is false inside the safety margin and once expired", () => {
    expect(isTokenUsable({ value: "t", expiresAt: now + TOKEN_SAFETY_MARGIN_MS }, now)).toBe(false);
    expect(isTokenUsable({ value: "t", expiresAt: now - 1 }, now)).toBe(false);
  });
});

describe("tokenExpiresAt", () => {
  it("converts seconds to an absolute millisecond timestamp", () => {
    expect(tokenExpiresAt(1_000, 3600)).toBe(1_000 + 3_600_000);
  });
});

describe("messages", () => {
  it("has a Spanish message for every failure and only cancellation is a non-error", () => {
    for (const [failure, message] of Object.entries(DRIVE_PICKER_MESSAGES)) {
      expect(message.length).toBeGreaterThan(10);
      expect(isCancellation(failure as keyof typeof DRIVE_PICKER_MESSAGES)).toBe(
        failure === "cancelled"
      );
    }
  });
});
