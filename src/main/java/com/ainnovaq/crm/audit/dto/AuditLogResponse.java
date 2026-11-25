package com.ainnovaq.crm.audit.dto;

import com.ainnovaq.crm.audit.AuditLog;

import java.time.Instant;

public record AuditLogResponse(
        Long id,
        String entityName,
        Long entityId,
        String fieldName,
        String oldValue,
        String newValue,
        String changedBy,
        Instant changedAt
) {
    public static AuditLogResponse from(AuditLog entity) {
        return new AuditLogResponse(
                entity.getId(),
                entity.getEntityName(),
                entity.getEntityId(),
                entity.getFieldName(),
                entity.getOldValue(),
                entity.getNewValue(),
                entity.getChangedBy(),
                entity.getChangedAt()
        );
    }
}
