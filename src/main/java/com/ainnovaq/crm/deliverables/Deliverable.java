package com.ainnovaq.crm.deliverables;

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

import java.time.Instant;

/**
 * A final file delivered for a contracted service (plan, render, legal
 * file, etc.), stored as a link (Google Drive) -- not an uploaded file.
 * Maps to the "deliverables" table created in V5__create_deliverables_table.sql.
 */
@Entity
@Table(name = "deliverables")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Deliverable {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    @Setter(AccessLevel.NONE)
    private Long id;

    @Column(name = "service_id", nullable = false)
    private Long serviceId;

    @Enumerated(EnumType.STRING)
    @Column(name = "type", nullable = false, length = 25)
    private DeliverableType type;

    @Column(name = "file_name", nullable = false, length = 255)
    private String fileName;

    @Column(name = "file_url", nullable = false, length = 500)
    private String fileUrl;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    private DeliverableStatus status;

    @CreationTimestamp
    @Column(name = "uploaded_at", nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Instant uploadedAt;

    public Deliverable(Long serviceId, DeliverableType type, String fileName, String fileUrl) {
        this.serviceId = serviceId;
        this.type = type;
        this.fileName = fileName;
        this.fileUrl = fileUrl;
        this.status = DeliverableStatus.PENDING_GENERATION;
    }
}
