package com.ainnovaq.crm.deliverables.dto;

import com.ainnovaq.crm.deliverables.Deliverable;
import com.ainnovaq.crm.deliverables.DeliverableStatus;
import com.ainnovaq.crm.deliverables.DeliverableType;

import java.time.Instant;

/**
 * A deliverable as the pipeline board needs it: the usual fields plus where it belongs (service
 * code, customer id and name). The extra fields come from other modules' public services, never
 * from their entities.
 */
public record DeliverableListItemResponse(
        Long id,
        Long serviceId,
        String serviceCode,
        Long customerId,
        String customerName,
        DeliverableType type,
        String fileName,
        String fileUrl,
        DeliverableStatus status,
        Instant uploadedAt
) {
    public static DeliverableListItemResponse from(Deliverable entity, String serviceCode,
                                                   Long customerId, String customerName) {
        return new DeliverableListItemResponse(
                entity.getId(),
                entity.getServiceId(),
                serviceCode,
                customerId,
                customerName,
                entity.getType(),
                entity.getFileName(),
                entity.getFileUrl(),
                entity.getStatus(),
                entity.getUploadedAt()
        );
    }
}
