package com.ainnovaq.crm.auth;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    /** Backs GET /users?search=: partial, case-insensitive match on the email. */
    Page<User> findByEmailContainingIgnoreCase(String search, Pageable pageable);
}
