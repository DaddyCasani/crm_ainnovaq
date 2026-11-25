package com.ainnovaq.crm.auth.dto;

import java.time.Instant;

public record LoginResponse(String token, Instant expiresAt) {
}
