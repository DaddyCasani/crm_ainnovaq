package com.ainnovaq.crm.customers.dto;

import jakarta.validation.constraints.NotNull;

/**
 * Body for PATCH /customers/{id}/status. Intentionally its own DTO, not part
 * of UpdateCustomerRequest: activating/deactivating a customer is a business
 * action, not a data edit, and may need different authorization rules later.
 */
public record ChangeStatusRequest(

        @NotNull(message = "active is required")
        Boolean active
) {
}
