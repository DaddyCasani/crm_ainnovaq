package com.ainnovaq.crm.customers.dto;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class DocumentNumberValidator implements ConstraintValidator<ValidDocumentNumber, CreateCustomerRequest> {

    @Override
    public boolean isValid(CreateCustomerRequest request, ConstraintValidatorContext context) {
        if (request == null || request.documentType() == null || request.documentNumber() == null) {

            return true;
        }

        String number = request.documentNumber();
        boolean valid = DocumentNumberFormat.matches(request.documentType(), number);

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
