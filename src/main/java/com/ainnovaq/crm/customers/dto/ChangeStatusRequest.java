package com.ainnovaq.crm.customers.dto;

import jakarta.validation.constraints.NotNull;

public record ChangeStatusRequest(

        @NotNull(message = "active is required")
        Boolean active
) {
}
