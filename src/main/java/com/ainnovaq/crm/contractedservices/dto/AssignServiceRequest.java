package com.ainnovaq.crm.contractedservices.dto;

import jakarta.validation.constraints.NotNull;

/** Body of PATCH /services/{id}/assign: the user who becomes the service's owner. */
public record AssignServiceRequest(
        @NotNull(message = "userId is required")
        Long userId
) {
}
