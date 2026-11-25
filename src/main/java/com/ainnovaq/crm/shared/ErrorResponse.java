package com.ainnovaq.crm.shared;

import java.time.Instant;

/**
 * Consistent shape for every error the API returns, no matter which
 * exception caused it. A predictable error format means the frontend can
 * handle ANY failed response the same way, instead of special-casing
 * validation errors vs. business errors vs. unexpected server errors.
 */
public record ErrorResponse(
        Instant timestamp,
        int status,
        String error,
        String message,
        String path
) {
}
