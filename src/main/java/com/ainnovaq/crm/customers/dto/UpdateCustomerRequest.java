package com.ainnovaq.crm.customers.dto;

import com.ainnovaq.crm.customers.DocumentType;
import com.ainnovaq.crm.customers.OriginChannel;
import com.ainnovaq.crm.customers.ProjectType;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

import java.util.Map;

/**
 * Data the caller may provide to update an existing customer via PATCH.
 * Every field is optional: a null field means "leave it unchanged", not
 * "clear it out".
 */
public record UpdateCustomerRequest(

        DocumentType documentType,

        String documentNumber,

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

        OriginChannel originChannel,

        Map<String, Object> contactData,

        @Size(max = 20, message = "whatsapp must be at most 20 characters")
        String whatsapp,

        ProjectType projectType,

        @Size(max = 200, message = "referredBy must be at most 200 characters")
        String referredBy,

        String notes,

        @Size(max = 500, message = "photoUrl must be at most 500 characters")
        String photoUrl,

        String driveFolderId,

        String driveFolderUrl
) {
}
