package com.ainnovaq.crm.dispatches.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Positive;
import org.hibernate.validator.constraints.URL;

import java.util.List;

public record CreateDispatchRequest(
        @NotBlank(message = "recipientEmail is required")
        @Email(message = "recipientEmail must be a valid email address")
        String recipientEmail,

        @URL(message = "driveFolderUrl must be a valid URL")
        String driveFolderUrl,

        @NotEmpty(message = "deliverableIds must contain at least one id")
        List<Long> deliverableIds,

        /**
         * Optional. Business days the EXTERNAL entity (SUNARP, municipality...) has to answer
         * after this dispatch. Null = this dispatch has no external deadline (e.g. plans sent
         * to the final client). @Positive is not @NotNull: it only checks the value when present.
         */
        @Positive(message = "responseDeadlineDays must be greater than 0")
        Integer responseDeadlineDays,

        /**
         * Optional. Institutional sender email address for this dispatch.
         * Allowed values: "proyectos@ainnovaq.com" or "saneamiento@ainnovaq.com".
         * When null or blank, the default SMTP username from application config is used.
         */
        @Email(message = "senderEmail must be a valid email address")
        String senderEmail
) {
    public CreateDispatchRequest(String recipientEmail, String driveFolderUrl, List<Long> deliverableIds, Integer responseDeadlineDays) {
        this(recipientEmail, driveFolderUrl, deliverableIds, responseDeadlineDays, null);
    }
}
