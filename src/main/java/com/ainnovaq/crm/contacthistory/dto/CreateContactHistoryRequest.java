package com.ainnovaq.crm.contacthistory.dto;

import com.ainnovaq.crm.contacthistory.ContactChannel;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record CreateContactHistoryRequest(

        @NotNull(message = "channel is required")
        ContactChannel channel,

        @NotBlank(message = "summary is required")
        @Size(max = 300, message = "summary must be at most 300 characters")
        String summary,

        String detail,

        Instant contactDate
) {
}
