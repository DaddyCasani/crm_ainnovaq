package com.ainnovaq.crm.auth.dto;

import com.ainnovaq.crm.auth.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateUserRequest(

        @NotBlank(message = "email is required")
        @Email(message = "email must be a valid email address")
        @Size(max = 150, message = "email must be at most 150 characters")
        String email,

        @NotBlank(message = "password is required")
        @Size(min = 6, message = "password must be at least 6 characters")
        String password,

        @NotNull(message = "role is required")
        Role role
) {

    @Override
    public String toString() {
        return "CreateUserRequest[email=" + email + ", password=***, role=" + role + "]";
    }
}
