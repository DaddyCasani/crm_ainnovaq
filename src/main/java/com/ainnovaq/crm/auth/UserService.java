package com.ainnovaq.crm.auth;

import com.ainnovaq.crm.auth.dto.ChangeUserStatusRequest;
import com.ainnovaq.crm.auth.dto.CreateUserRequest;
import com.ainnovaq.crm.auth.dto.UserResponse;
import com.ainnovaq.crm.shared.PagedResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Collection;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public UserService(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Transactional
    public UserResponse create(CreateUserRequest request) {
        // The email is stored exactly as typed (no case normalization), same as
        // login compares it. Consequence: "Ana@x.com" and "ana@x.com" count as
        // different accounts, because the UNIQUE constraint is case-sensitive.
        String email = request.email();

        if (userRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A user with email '" + email + "' already exists");
        }

        // Same hashing as the Day 12 seed: BCrypt, never the raw password.
        String passwordHash = passwordEncoder.encode(request.password());

        User saved = userRepository.save(new User(email, passwordHash, request.role()));
        return UserResponse.from(saved);
    }

    /**
     * Soft deactivation, never DELETE: the user's email stays in audit_log
     * (changedBy) and dispatches (dispatchedBy), and those rows keep meaning.
     * Idempotent, like customers: asking for the state it already has is a no-op.
     */
    @Transactional
    public UserResponse changeStatus(Long id, ChangeUserStatusRequest request) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No user found with id " + id));

        // An ADMIN who deactivates themselves is locked out immediately, and if
        // they were the last ADMIN nobody could manage users anymore.
        String currentEmail = SecurityContextHolder.getContext().getAuthentication().getName();
        if (!request.active() && user.getEmail().equals(currentEmail)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "You cannot deactivate your own account");
        }

        if (user.isActive() == request.active()) {
            return UserResponse.from(user);
        }

        user.setActive(request.active());
        return UserResponse.from(userRepository.saveAndFlush(user));
    }

    /**
     * Public API for other modules: the JWT only carries the email, but some
     * columns (e.g. contracted_services.taken_by_user_id) store the user id.
     * Returns a plain Long so callers never touch the User entity.
     */
    @Transactional(readOnly = true)
    public Long findIdByEmail(String email) {
        return userRepository.findByEmail(email)
                .map(User::getId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                        "No user found with email " + email));
    }

    /**
     * Public API for other modules (assigning a service): the email of an ACTIVE user.
     * 404 if the id does not exist, 409 if the account is deactivated: work must not be
     * handed to someone who can no longer log in.
     */
    @Transactional(readOnly = true)
    public String findActiveEmailById(Long id) {
        User user = userRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No user found with id " + id));
        if (!user.isActive()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "El usuario " + user.getEmail() + " está dado de baja: no se le puede asignar trabajo");
        }
        return user.getEmail();
    }

    /**
     * Public API for other modules: id -> email for a whole batch in ONE query
     * (WHERE id IN (...)), so a page of 20 services needs 1 lookup, not 20.
     * Unknown ids are simply absent from the map.
     */
    @Transactional(readOnly = true)
    public Map<Long, String> findEmailsByIds(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of(); // skip the query: "IN ()" has nothing to look for
        }
        return userRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(User::getId, User::getEmail));
    }

    @Transactional(readOnly = true)
    public PagedResponse<UserResponse> findAll(String search, Pageable pageable) {
        Page<User> page = (search == null || search.isBlank())
                ? userRepository.findAll(pageable)
                : userRepository.findByEmailContainingIgnoreCase(search.trim(), pageable);
        return PagedResponse.from(page, UserResponse::from);
    }
}
