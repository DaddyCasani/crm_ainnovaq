package com.ainnovaq.crm.auth;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.enums.SecuritySchemeType;
import io.swagger.v3.oas.annotations.info.Info;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.security.SecurityScheme;
import org.springframework.context.annotation.Configuration;

/**
 * OpenAPI 3 document + JWT Bearer scheme for Swagger UI's Authorize button.
 * After POST /auth/login, paste the token there (without the word "Bearer");
 * Swagger then sends Authorization on every Try it out.
 */
@Configuration
@OpenAPIDefinition(
        info = @Info(
                title = "AINNOVAQ CRM API",
                version = "1.0",
                description = "CRM de Clientes. Login at POST /auth/login, then Authorize with the returned JWT."
        ),
        security = @SecurityRequirement(name = "bearerAuth")
)
@SecurityScheme(
        name = "bearerAuth",
        type = SecuritySchemeType.HTTP,
        scheme = "bearer",
        bearerFormat = "JWT",
        description = "JWT from POST /auth/login. Paste the token only — do not include the word Bearer."
)
public class OpenApiConfig {
}
