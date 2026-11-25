package com.ainnovaq.crm.deliverables.dto;

import com.ainnovaq.crm.deliverables.DeliverableStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateDeliverableStatusRequest(
        @NotNull(message = "status is required")
        DeliverableStatus status
) {
}
