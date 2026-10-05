package com.innovaq.crm.auth;

import com.innovaq.crm.auth.dto.LoginRequest;
import com.innovaq.crm.auth.dto.LoginResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirements;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
@Tag(name = "Auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    /**
     * Only public endpoint in the whole API (see SecurityConfig). No
     * self-registration: users are created manually for now. No per-role
     * (ADMIN vs EMPLOYEE) authorization yet -- any logged-in user can call
     * every endpoint; that's intentionally deferred and documented here.
     */
    @PostMapping("/login")
    @SecurityRequirements
    @Operation(
            summary = "Log in and get a JWT",
            description = """
                    Returns token and expiresAt. In Swagger UI: copy token from the response, \
                    click Authorize (lock icon at the top), paste only the token (not the word Bearer). \
                    After that, Try it out on any other endpoint sends Authorization automatically.
                    """
    )
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }
}
