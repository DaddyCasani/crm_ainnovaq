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
        /**
         * Token of the public tracking link {public-base-url}/r/{token} that the dispatch email
         * carries. It is exposed so the team can resend that SAME link (e.g. by WhatsApp) and the
         * client's first access is still recorded. Never share the raw Drive URL instead.
         */
        UUID trackingToken,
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
                entity.getTrackingToken(),
                entity.getFirstAccessedAt(),
                entity.getResponseDeadlineDate(),
                entity.getResponseReceivedAt()
        );
    }
}
