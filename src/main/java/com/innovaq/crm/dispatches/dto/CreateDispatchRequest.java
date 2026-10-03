package com.innovaq.crm.dispatches.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import org.hibernate.validator.constraints.URL;

import java.util.List;

public record CreateDispatchRequest(
        @NotBlank(message = "recipientEmail is required")
        @Email(message = "recipientEmail must be a valid email address")
        String recipientEmail,

        @URL(message = "driveFolderUrl must be a valid URL")
        String driveFolderUrl,

        @NotEmpty(message = "deliverableIds must contain at least one id")
        List<Long> deliverableIds
) {
}
