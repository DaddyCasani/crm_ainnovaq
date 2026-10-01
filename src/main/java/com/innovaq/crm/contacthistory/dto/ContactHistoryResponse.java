package com.innovaq.crm.contacthistory.dto;

import com.innovaq.crm.contacthistory.ContactChannel;
import com.innovaq.crm.contacthistory.ContactHistory;

import java.time.Instant;

public record ContactHistoryResponse(
        Long id,
        Long customerId,
        ContactChannel channel,
        String summary,
        String detail,
        Instant contactDate,
        Instant createdAt
) {

    public static ContactHistoryResponse from(ContactHistory entity) {
        return new ContactHistoryResponse(
                entity.getId(),
                entity.getCustomerId(),
                entity.getChannel(),
                entity.getSummary(),
                entity.getDetail(),
                entity.getContactDate(),
                entity.getCreatedAt()
        );
    }
}
