package com.ainnovaq.crm.auth.dto;

import jakarta.validation.constraints.NotNull;

public record ChangeUserStatusRequest(

        @NotNull(message = "active is required")
        Boolean active
) {
}
