package com.ainnovaq.crm.auth;

import com.ainnovaq.crm.auth.dto.LoginRequest;
import com.ainnovaq.crm.auth.dto.LoginResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

    private static final String INVALID_CREDENTIALS_MESSAGE = "Invalid email or password";

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(UserRepository userRepository, PasswordEncoder passwordEncoder, JwtService jwtService) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.email())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, INVALID_CREDENTIALS_MESSAGE));

        // Same generic message and status whether the email doesn't exist or the
        // password is wrong: if a 404-like distinct message existed for "email
        // not found", an attacker could probe emails one by one and learn which
        // ones have accounts in this system (user enumeration), even without ever
        // guessing a password.
        if (!user.isActive() || !passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, INVALID_CREDENTIALS_MESSAGE);
        }

        JwtService.TokenDetails tokenDetails = jwtService.generate(user.getEmail(), user.getRole());
        return new LoginResponse(tokenDetails.token(), tokenDetails.expiresAt());
    }
}
