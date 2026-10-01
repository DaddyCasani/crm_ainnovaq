package com.innovaq.crm.customers.dto;

import com.innovaq.crm.customers.CommercialNote;
import com.innovaq.crm.customers.Customer;
import com.innovaq.crm.customers.DocumentType;
import com.innovaq.crm.customers.OriginChannel;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/**
 * Shape of a customer as returned by the API. Built from a Customer entity,
 * never the entity itself.
 */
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
                customer.getCreatedAt(),
                customer.getUpdatedAt()
        );
    }
}
