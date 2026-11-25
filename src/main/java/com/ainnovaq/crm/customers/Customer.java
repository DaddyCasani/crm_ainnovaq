package com.ainnovaq.crm.customers;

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
import org.hibernate.annotations.UpdateTimestamp;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * Customer record. Maps to the "customers" table created in
 * V1__create_customers_table.sql.
 */
@Entity
@Table(name = "customers")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    @Setter(AccessLevel.NONE)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "document_type", nullable = false, length = 10)
    private DocumentType documentType;

    @Column(name = "document_number", nullable = false, unique = true, length = 20)
    private String documentNumber;

    @Column(name = "legal_name", nullable = false, length = 150)
    private String legalName;

    @Column(name = "phone", length = 20)
    private String phone;

    @Column(name = "primary_email", length = 150)
    private String primaryEmail;

    @Column(name = "address", length = 300)
    private String address;

    @Column(name = "district", length = 100)
    private String district;

    @Enumerated(EnumType.STRING)
    @Column(name = "origin_channel", nullable = false, length = 20)
    private OriginChannel originChannel;

    @Column(name = "active", nullable = false)
    private boolean active = true;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "commercial_notes", columnDefinition = "jsonb", nullable = false)
    private List<CommercialNote> commercialNotes = List.of();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "contact_data", columnDefinition = "jsonb", nullable = false)
    private Map<String, Object> contactData = Map.of();

    @Column(name = "whatsapp", length = 20)
    private String whatsapp;

    @Enumerated(EnumType.STRING)
    @Column(name = "project_type", length = 50)
    private ProjectType projectType;

    @Column(name = "referred_by", length = 200)
    private String referredBy;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "photo_url", length = 500)
    private String photoUrl;

    @Column(name = "drive_folder_id", length = 100)
    private String driveFolderId;

    @Column(name = "drive_folder_url", length = 500)
    private String driveFolderUrl;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    @Setter(AccessLevel.NONE)
    private Instant updatedAt;

    /** Constructor for creating a new customer with the required fields. */
    public Customer(DocumentType documentType, String documentNumber, String legalName,
                     OriginChannel originChannel) {
        this.documentType = documentType;
        this.documentNumber = documentNumber;
        this.legalName = legalName;
        this.originChannel = originChannel;
        this.active = true;
    }
}
