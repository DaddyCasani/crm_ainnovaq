package com.ainnovaq.crm.auth.dto;

import com.ainnovaq.crm.auth.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

/**
 * Data an ADMIN provides to create a user. This is the ONLY place the
 * password exists as plain text: UserService hashes it with BCrypt before
 * anything is saved, and no response DTO has a password field at all.
 */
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

    /** Records print every field in toString(); keep the password out of any log line. */
    @Override
    public String toString() {
        return "CreateUserRequest[email=" + email + ", password=***, role=" + role + "]";
    }
}
