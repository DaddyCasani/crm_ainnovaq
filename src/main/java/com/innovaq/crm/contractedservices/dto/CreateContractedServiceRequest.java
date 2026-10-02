package com.innovaq.crm.contractedservices.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDate;

public record CreateContractedServiceRequest(
        @NotNull(message = "customerId is required")
        Long customerId,

        @NotBlank(message = "serviceName is required")
        String serviceName,

        @NotNull(message = "promisedDate is required")
        @FutureOrPresent(message = "promisedDate cannot be in the past")
        LocalDate promisedDate
) {
}
