package com.ainnovaq.crm.auth.dto;

import jakarta.validation.constraints.NotNull;

/**
 * Body for PATCH /users/{id}/status. Its own DTO (not shared with customers)
 * so the auth module does not depend on the customers module.
 */
public record ChangeUserStatusRequest(

        @NotNull(message = "active is required")
        Boolean active
) {
}
