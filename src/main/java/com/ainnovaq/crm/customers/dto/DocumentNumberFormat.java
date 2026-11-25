package com.ainnovaq.crm.customers.dto;

import com.ainnovaq.crm.customers.DocumentType;

/**
 * Single source of truth for what a valid documentNumber looks like per
 * documentType. Used by DocumentNumberValidator (creation, via Bean
 * Validation) and by CustomerService (update, applied manually because it
 * needs the entity's already-persisted documentType when the request
 * doesn't send a new one).
 */
public final class DocumentNumberFormat {

    private DocumentNumberFormat() {
    }

    public static boolean matches(DocumentType type, String number) {
        if (type == null || number == null) {
            return false;
        }
        return switch (type) {
            case DNI -> number.matches("\\d{8}");
            case RUC -> number.matches("\\d{11}");
            case CE -> number.matches("[A-Za-z0-9]{9,12}");
        };
    }
}
