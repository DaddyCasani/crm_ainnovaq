package com.ainnovaq.crm.customers.dto;

import com.ainnovaq.crm.customers.DocumentType;
import com.ainnovaq.crm.customers.OriginChannel;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.Map;

/**
 * Data the caller must provide to create a new customer.
 * Fields controlled by the server (active, timestamps, commercialNotes)
 * are intentionally NOT part of this request.
 */
@ValidDocumentNumber
public record CreateCustomerRequest(

        @NotNull(message = "documentType is required")
        DocumentType documentType,

        @NotBlank(message = "documentNumber is required")
        String documentNumber,

        @NotBlank(message = "legalName is required")
        @Size(max = 150, message = "legalName must be at most 150 characters")
        String legalName,

        @Size(max = 20, message = "phone must be at most 20 characters")
        String phone,

        @Email(message = "primaryEmail must be a valid email address")
        @Size(max = 150, message = "primaryEmail must be at most 150 characters")
        String primaryEmail,

        @Size(max = 300, message = "address must be at most 300 characters")
        String address,

        @Size(max = 100, message = "district must be at most 100 characters")
        String district,

        @NotNull(message = "originChannel is required")
        OriginChannel originChannel,

        Map<String, Object> contactData,

        String driveFolderId,

        String driveFolderUrl
) {
}
