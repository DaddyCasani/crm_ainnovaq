package com.ainnovaq.crm.contacthistory.dto;

import com.ainnovaq.crm.contacthistory.ContactChannel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

/**
 * Data needed to log a contact interaction for a customer. customerId is NOT
 * here: it comes from the URL path (/customers/{customerId}/contact-history),
 * not from the body - the resource is already scoped to a customer.
 */
public record CreateContactHistoryRequest(

        @NotNull(message = "channel is required")
        ContactChannel channel,

        @NotBlank(message = "summary is required")
        @Size(max = 300, message = "summary must be at most 300 characters")
        String summary,

        String detail,

        /** Optional: if not sent, the service defaults it to Instant.now(). */
        Instant contactDate
) {
}
