package com.innovaq.crm.auth;

import com.innovaq.crm.auth.dto.LoginRequest;
import com.innovaq.crm.auth.dto.LoginResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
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
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }
}
