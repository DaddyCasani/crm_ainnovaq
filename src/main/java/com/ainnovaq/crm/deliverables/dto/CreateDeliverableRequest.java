package com.ainnovaq.crm.deliverables.dto;

import com.ainnovaq.crm.deliverables.DeliverableType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateDeliverableRequest(
        @NotNull(message = "type is required")
        DeliverableType type,

        @NotBlank(message = "fileName is required")
        @Size(max = 255, message = "fileName must be at most 255 characters")
        String fileName,

        @NotBlank(message = "fileUrl is required")
        @Size(max = 500, message = "fileUrl must be at most 500 characters")
        @Pattern(regexp = "^(https?://|/).*", message = "fileUrl must be a valid URL or path")
        String fileUrl
) {
}
