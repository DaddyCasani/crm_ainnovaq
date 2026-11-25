package com.ainnovaq.crm.customers.dto;

import com.ainnovaq.crm.customers.CommercialNote;
import com.ainnovaq.crm.customers.Customer;
import com.ainnovaq.crm.customers.DocumentType;
import com.ainnovaq.crm.customers.OriginChannel;
import com.ainnovaq.crm.customers.ProjectType;

import java.time.Instant;
import java.util.List;
import java.util.Map;

public record CustomerResponse(
        Long id,
        DocumentType documentType,
        String documentNumber,
        String legalName,
        String phone,
        String primaryEmail,
        String address,
        String district,
        OriginChannel originChannel,
        boolean active,
        List<CommercialNote> commercialNotes,
        Map<String, Object> contactData,
        String whatsapp,
        ProjectType projectType,
        String referredBy,
        String notes,
        String photoUrl,
        String driveFolderId,
        String driveFolderUrl,
        Instant createdAt,
        Instant updatedAt
) {

    public static CustomerResponse from(Customer customer) {
        return new CustomerResponse(
                customer.getId(),
                customer.getDocumentType(),
                customer.getDocumentNumber(),
                customer.getLegalName(),
                customer.getPhone(),
                customer.getPrimaryEmail(),
                customer.getAddress(),
                customer.getDistrict(),
                customer.getOriginChannel(),
                customer.isActive(),
                customer.getCommercialNotes(),
                customer.getContactData(),
                customer.getWhatsapp(),
                customer.getProjectType(),
                customer.getReferredBy(),
                customer.getNotes(),
                customer.getPhotoUrl(),
                customer.getDriveFolderId(),
                customer.getDriveFolderUrl(),
                customer.getCreatedAt(),
                customer.getUpdatedAt()
        );
    }
}
