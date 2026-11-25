package com.ainnovaq.crm.contractedservices.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public record CreateContractedServiceRequest(
        @NotNull(message = "customerId is required")
        Long customerId,

        @NotBlank(message = "serviceName is required")
        String serviceName,

        @NotNull(message = "businessDaysToComplete is required")
        @Positive(message = "businessDaysToComplete must be greater than 0")
        Integer businessDaysToComplete
) {
}
