package com.ainnovaq.crm.contractedservices.dto;

import com.ainnovaq.crm.contractedservices.ContractedService;
import com.ainnovaq.crm.contractedservices.ServiceStatus;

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
        Long takenByUserId,
        String takenByEmail,
        Instant createdAt,
        Instant updatedAt
) {

    public static ContractedServiceResponse from(ContractedService entity, String takenByEmail) {
        return new ContractedServiceResponse(
                entity.getId(),
                entity.getCustomerId(),
                entity.getCode(),
                entity.getServiceName(),
                entity.getContractDate(),
                entity.getPromisedDate(),
                entity.getStatus(),
                entity.getTakenByUserId(),
                takenByEmail,
                entity.getCreatedAt(),
                entity.getUpdatedAt()
        );
    }
}
