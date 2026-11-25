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

    /**
     * takenByEmail lives in another module's table (users), so the entity cannot
     * provide it: the caller (ContractedServiceService) looks it up and passes it
     * in. It is null exactly when nobody has taken the service.
     */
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
