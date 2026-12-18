package com.ainnovaq.crm.customers.dto;

import com.ainnovaq.crm.customers.DocumentType;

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
