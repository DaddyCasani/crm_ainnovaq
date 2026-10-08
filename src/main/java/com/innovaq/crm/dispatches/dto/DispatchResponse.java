package com.innovaq.crm.dispatches.dto;

import com.innovaq.crm.dispatches.Dispatch;
import com.innovaq.crm.dispatches.DispatchStatus;
import com.innovaq.crm.dispatches.SentDocument;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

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
        /** First time the client opened the email's tracking link; null = not seen yet. */
        Instant firstAccessedAt,
        /** Deadline for the external entity (SUNARP, municipality...) to answer; null = not applicable. */
        LocalDate responseDeadlineDate,
        /** When the external entity's response was registered; null = still waiting (or not applicable). */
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
                entity.getFirstAccessedAt(),
                entity.getResponseDeadlineDate(),
                entity.getResponseReceivedAt()
        );
    }
}
