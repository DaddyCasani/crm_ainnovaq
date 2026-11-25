package com.ainnovaq.crm.auth.dto;

import com.ainnovaq.crm.auth.Role;
import com.ainnovaq.crm.auth.User;

import java.time.Instant;

/**
 * What the API returns about a user. There is deliberately no passwordHash
 * field: not even the hash has any reason to leave the server.
 */
public record UserResponse(
        Long id,
        String email,
        Role role,
        boolean active,
        Instant createdAt
) {

    public static UserResponse from(User entity) {
        return new UserResponse(
                entity.getId(),
                entity.getEmail(),
                entity.getRole(),
                entity.isActive(),
                entity.getCreatedAt()
        );
    }
}
