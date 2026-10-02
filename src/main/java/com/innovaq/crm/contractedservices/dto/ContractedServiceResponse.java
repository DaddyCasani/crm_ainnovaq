package com.innovaq.crm.contractedservices.dto;

import com.innovaq.crm.contractedservices.ContractedService;
import com.innovaq.crm.contractedservices.ServiceStatus;

import java.time.Instant;
import java.time.LocalDate;

public record ContractedServiceResponse(
        Long id,
        Long customerId,
        String code,
        String serviceName,
        Instant contractDate,
        LocalDate promisedDate,
        ServiceStatus status,
        Instant createdAt,
        Instant updatedAt
) {
    public static ContractedServiceResponse from(ContractedService entity) {
        return new ContractedServiceResponse(
                entity.getId(),
                entity.getCustomerId(),
                entity.getCode(),
                entity.getServiceName(),
                entity.getContractDate(),
                entity.getPromisedDate(),
                entity.getStatus(),
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }
}
