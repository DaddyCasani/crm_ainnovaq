package com.ainnovaq.crm.contractedservices.dto;

import jakarta.validation.constraints.NotNull;

public record AssignServiceRequest(
        @NotNull(message = "userId is required")
        Long userId
) {
}
