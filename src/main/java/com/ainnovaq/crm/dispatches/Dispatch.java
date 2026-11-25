package com.ainnovaq.crm.dispatches;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

/**
 * Record of an email dispatch of deliverables for a contracted service.
 * Maps to the "dispatches" table created in V6__create_dispatches_table.sql.
 */
@Entity
@Table(name = "dispatches")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Dispatch {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    @Setter(AccessLevel.NONE)
    private Long id;

    @Column(name = "service_id", nullable = false)
    private Long serviceId;

    @Column(name = "recipient_email", nullable = false, length = 150)
    private String recipientEmail;

    @Column(name = "subject", nullable = false, length = 255)
    private String subject;

    @Column(name = "drive_folder_url", length = 500)
    private String driveFolderUrl;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "sent_documents", columnDefinition = "jsonb", nullable = false)
    private List<SentDocument> sentDocuments = List.of();

    @Enumerated(EnumType.STRING)
    @Column(name = "dispatch_status", nullable = false, length = 10)
    private DispatchStatus dispatchStatus;

    /** Email of the authenticated user who triggered the dispatch (set from SecurityContextHolder). */
    @Column(name = "dispatched_by", length = 150)
    private String dispatchedBy;

    @CreationTimestamp
    @Column(name = "dispatched_at", nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Instant dispatchedAt;

    /**
     * Date by which the external entity (SUNARP, municipality...) should have answered;
     * null = this dispatch has no external deadline. Calculated once at dispatch time.
     */
    @Column(name = "response_deadline_date", updatable = false)
    private LocalDate responseDeadlineDate;

    /**
     * Moment the external entity's response was registered; null = still waiting.
     * Written ONLY by the atomic UPDATE in DispatchRepository (first registration wins),
     * never through this entity, so there is deliberately no setter.
     */
    @Column(name = "response_received_at", insertable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Instant responseReceivedAt;

    /**
     * Unguessable token used in the public link /r/{token} that goes in the email.
     * Generated once in the constructor and never changed afterwards.
     */
    @Column(name = "tracking_token", nullable = false, unique = true, updatable = false)
    @Setter(AccessLevel.NONE)
    private UUID trackingToken;

    /**
     * First time the client opened the tracking link; null = not opened yet.
     * Written ONLY by an atomic UPDATE in DispatchRepository (see step 6), never
     * through this entity, so there is deliberately no setter.
     */
    @Column(name = "first_accessed_at", insertable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Instant firstAccessedAt;

    public Dispatch(Long serviceId, String recipientEmail, String subject, String driveFolderUrl,
                     List<SentDocument> sentDocuments, DispatchStatus dispatchStatus) {
        this.serviceId = serviceId;
        this.recipientEmail = recipientEmail;
        this.subject = subject;
        this.driveFolderUrl = driveFolderUrl;
        this.sentDocuments = sentDocuments;
        this.dispatchStatus = dispatchStatus;
        this.trackingToken = UUID.randomUUID();
    }
}
