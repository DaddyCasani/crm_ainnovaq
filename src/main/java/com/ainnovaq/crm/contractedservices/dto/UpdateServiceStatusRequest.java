package com.ainnovaq.crm.contractedservices.dto;

import com.ainnovaq.crm.contractedservices.ServiceStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateServiceStatusRequest(
        @NotNull(message = "status is required")
        ServiceStatus status
) {
}
