package com.ainnovaq.crm.customers.dto;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * Validates that documentNumber matches the expected format for documentType.
 * Placed at class level because the rule needs to read two fields at once.
 */
@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = DocumentNumberValidator.class)
public @interface ValidDocumentNumber {

    String message() default "documentNumber does not match the expected format for documentType";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
