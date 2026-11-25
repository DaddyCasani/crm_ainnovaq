package com.ainnovaq.crm.customers;

import java.time.LocalDate;

/**
 * Loose commercial note inside the customer record (JSONB column).
 * This is NOT the full commercial contact history (that will be its own table).
 */
public record CommercialNote(LocalDate date, String text) {
}
