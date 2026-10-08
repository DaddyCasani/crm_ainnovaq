package com.innovaq.crm.deliverables.dto;

import com.innovaq.crm.deliverables.DeliverableStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateDeliverableStatusRequest(
        @NotNull(message = "status is required")
        DeliverableStatus status
) {
}
