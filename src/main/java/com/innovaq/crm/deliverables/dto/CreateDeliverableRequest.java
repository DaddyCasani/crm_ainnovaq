package com.innovaq.crm.deliverables.dto;

import com.innovaq.crm.deliverables.DeliverableType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.hibernate.validator.constraints.URL;

public record CreateDeliverableRequest(
        @NotNull(message = "type is required")
        DeliverableType type,

        @NotBlank(message = "fileName is required")
        String fileName,

        @NotBlank(message = "fileUrl is required")
        @URL(message = "fileUrl must be a valid URL")
        String fileUrl
) {
}
