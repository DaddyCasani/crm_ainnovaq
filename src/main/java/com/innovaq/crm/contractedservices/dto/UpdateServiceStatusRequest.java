package com.innovaq.crm.contractedservices.dto;

import com.innovaq.crm.contractedservices.ServiceStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateServiceStatusRequest(
        @NotNull(message = "status is required")
        ServiceStatus status
) {
}
