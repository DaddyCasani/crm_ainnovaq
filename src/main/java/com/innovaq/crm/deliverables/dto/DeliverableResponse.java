package com.innovaq.crm.deliverables.dto;

import com.innovaq.crm.deliverables.Deliverable;
import com.innovaq.crm.deliverables.DeliverableType;

import java.time.Instant;

public record DeliverableResponse(
        Long id,
        Long serviceId,
        DeliverableType type,
        String fileName,
        String fileUrl,
        Instant uploadedAt
) {
    public static DeliverableResponse from(Deliverable entity) {
        return new DeliverableResponse(
                entity.getId(),
                entity.getServiceId(),
                entity.getType(),
                entity.getFileName(),
                entity.getFileUrl(),
                entity.getUploadedAt()
        );
    }
}
