package com.ainnovaq.crm.deliverables.dto;

import com.ainnovaq.crm.deliverables.Deliverable;
import com.ainnovaq.crm.deliverables.DeliverableStatus;
import com.ainnovaq.crm.deliverables.DeliverableType;

import java.time.Instant;

public record DeliverableResponse(
        Long id,
        Long serviceId,
        DeliverableType type,
        String fileName,
        String fileUrl,
        DeliverableStatus status,
        Instant uploadedAt
) {
    public static DeliverableResponse from(Deliverable entity) {
        return new DeliverableResponse(
                entity.getId(),
                entity.getServiceId(),
                entity.getType(),
                entity.getFileName(),
                entity.getFileUrl(),
                entity.getStatus(),
                entity.getUploadedAt()
        );
    }
}
