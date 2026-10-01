package com.innovaq.crm.customers.dto;

import com.innovaq.crm.customers.DocumentType;
import com.innovaq.crm.customers.OriginChannel;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

import java.util.Map;

/**
 * Data the caller may provide to update an existing customer via PATCH.
 * Every field is optional: a null field means "leave it unchanged", not
 * "clear it out". That is why this record does NOT reuse @NotNull/@NotBlank
 * from CreateCustomerRequest - those would force every field to be present
 * on every request, which defeats the point of a partial update.
 *
 * @Size and @Email are kept: both only run their check when the field is
 * non-null, so they still validate format without forcing presence.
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

        Map<String, Object> contactData
) {
}
