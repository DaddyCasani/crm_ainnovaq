package com.innovaq.crm.customers;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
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
public class Customer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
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

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    /** Empty constructor required by JPA/Hibernate (creates instances via reflection). */
    protected Customer() {
    }

    /** Constructor for creating a new customer with the required fields. */
    public Customer(DocumentType documentType, String documentNumber, String legalName,
                     OriginChannel originChannel) {
        this.documentType = documentType;
        this.documentNumber = documentNumber;
        this.legalName = legalName;
        this.originChannel = originChannel;
        this.active = true;
    }

    public Long getId() {
        return id;
    }

    public DocumentType getDocumentType() {
        return documentType;
    }

    public void setDocumentType(DocumentType documentType) {
        this.documentType = documentType;
    }

    public String getDocumentNumber() {
        return documentNumber;
    }

    public void setDocumentNumber(String documentNumber) {
        this.documentNumber = documentNumber;
    }

    public String getLegalName() {
        return legalName;
    }

    public void setLegalName(String legalName) {
        this.legalName = legalName;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getPrimaryEmail() {
        return primaryEmail;
    }

    public void setPrimaryEmail(String primaryEmail) {
        this.primaryEmail = primaryEmail;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getDistrict() {
        return district;
    }

    public void setDistrict(String district) {
        this.district = district;
    }

    public OriginChannel getOriginChannel() {
        return originChannel;
    }

    public void setOriginChannel(OriginChannel originChannel) {
        this.originChannel = originChannel;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }

    public List<CommercialNote> getCommercialNotes() {
        return commercialNotes;
    }

    public void setCommercialNotes(List<CommercialNote> commercialNotes) {
        this.commercialNotes = commercialNotes;
    }

    public Map<String, Object> getContactData() {
        return contactData;
    }

    public void setContactData(Map<String, Object> contactData) {
        this.contactData = contactData;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
