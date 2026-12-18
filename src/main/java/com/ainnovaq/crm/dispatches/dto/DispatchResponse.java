package com.ainnovaq.crm.dispatches.dto;

import com.ainnovaq.crm.dispatches.Dispatch;
import com.ainnovaq.crm.dispatches.DispatchStatus;
import com.ainnovaq.crm.dispatches.SentDocument;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public record DispatchResponse(
        Long id,
        Long serviceId,
        String recipientEmail,
        String subject,
        String driveFolderUrl,
        List<SentDocument> sentDocuments,
        DispatchStatus dispatchStatus,
        String dispatchedBy,
        Instant dispatchedAt,
        UUID trackingToken,
        Instant firstAccessedAt,
        LocalDate responseDeadlineDate,
        Instant responseReceivedAt
) {
    public static DispatchResponse from(Dispatch entity) {
        return new DispatchResponse(
                entity.getId(),
                entity.getServiceId(),
                entity.getRecipientEmail(),
                entity.getSubject(),
                entity.getDriveFolderUrl(),
                entity.getSentDocuments(),
                entity.getDispatchStatus(),
                entity.getDispatchedBy(),
                entity.getDispatchedAt(),
                entity.getTrackingToken(),
                entity.getFirstAccessedAt(),
                entity.getResponseDeadlineDate(),
                entity.getResponseReceivedAt()
        );
    }
}
