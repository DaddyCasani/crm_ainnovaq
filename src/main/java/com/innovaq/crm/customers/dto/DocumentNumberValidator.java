package com.innovaq.crm.customers.dto;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

/**
 * DNI: exactly 8 digits.
 * RUC: exactly 11 digits.
 * CE (carné de extranjería): 9 to 12 alphanumeric characters.
 */
public class DocumentNumberValidator implements ConstraintValidator<ValidDocumentNumber, CreateCustomerRequest> {

    @Override
    public boolean isValid(CreateCustomerRequest request, ConstraintValidatorContext context) {
        if (request == null || request.documentType() == null || request.documentNumber() == null) {
            // Let @NotNull/@NotBlank on the individual fields report missing values.
            return true;
        }

        String number = request.documentNumber();
        boolean valid = switch (request.documentType()) {
            case DNI -> number.matches("\\d{8}");
            case RUC -> number.matches("\\d{11}");
            case CE -> number.matches("[A-Za-z0-9]{9,12}");
        };

        if (!valid) {
            context.disableDefaultConstraintViolation();
            context.buildConstraintViolationWithTemplate(
                            "'" + number + "' is not a valid number for document type " + request.documentType())
                    .addPropertyNode("documentNumber")
                    .addConstraintViolation();
        }

        return valid;
    }
}
