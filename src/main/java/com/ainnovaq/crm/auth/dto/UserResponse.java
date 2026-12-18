package com.ainnovaq.crm.auth.dto;

import com.ainnovaq.crm.auth.Role;
import com.ainnovaq.crm.auth.User;

import java.time.Instant;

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
