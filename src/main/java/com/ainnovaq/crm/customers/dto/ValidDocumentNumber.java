package com.ainnovaq.crm.customers.dto;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

@Target(ElementType.TYPE)
@Retention(RetentionPolicy.RUNTIME)
@Constraint(validatedBy = DocumentNumberValidator.class)
public @interface ValidDocumentNumber {

    String message() default "documentNumber does not match the expected format for documentType";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
