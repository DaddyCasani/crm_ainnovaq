package com.innovaq.crm.auth;

import com.innovaq.crm.auth.dto.ChangeUserStatusRequest;
import com.innovaq.crm.auth.dto.CreateUserRequest;
import com.innovaq.crm.auth.dto.UserResponse;
import com.innovaq.crm.shared.PagedResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.SortDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** User management. Endpoints that change data (create, status) are ADMIN-only; listing is open to any logged-in user. */
@RestController
@RequestMapping("/users")
@Tag(name = "Users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserResponse> create(@Valid @RequestBody CreateUserRequest request) {
        UserResponse response = userService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public UserResponse changeStatus(@PathVariable Long id,
                                       @Valid @RequestBody ChangeUserStatusRequest request) {
        return userService.changeStatus(id, request);
    }

    // Default order by id: without any sort, Postgres gives no guarantee of
    // row order, so consecutive pages could repeat or skip users.
    @GetMapping
    public PagedResponse<UserResponse> findAll(@RequestParam(required = false) String search,
                                                 @SortDefault(sort = "id") Pageable pageable) {
        return userService.findAll(search, pageable);
    }
}
