package com.ainnovaq.crm.contractedservices;

import com.ainnovaq.crm.auth.UserService;
import com.ainnovaq.crm.contractedservices.dto.ContractedServiceResponse;
import com.ainnovaq.crm.customers.CustomerService;
import com.ainnovaq.crm.holidays.BusinessDayCalculator;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/**
 * The ownership rule, with the collaborators mocked: no database, no Spring context.
 * Rule: acting on a service (mark ready, cancel, dispatch) is only for its owner or an ADMIN,
 * and a service nobody has taken cannot be acted on by anyone.
 */
class ServiceOwnershipTests {

    private static final long SERVICE_ID = 10L;
    private static final long ME = 1L;
    private static final long SOMEONE_ELSE = 2L;

    private final ContractedServiceRepository repository = mock(ContractedServiceRepository.class);
    private final UserService userService = mock(UserService.class);
    private final ContractedServiceService service = new ContractedServiceService(
            repository, mock(CustomerService.class), mock(BusinessDayCalculator.class), userService,
            Clock.systemUTC());

    @BeforeEach
    void setUp() {
        when(userService.findIdByEmail("me@innovaq.com")).thenReturn(ME);
        when(userService.findEmailsByIds(any())).thenReturn(Map.of(SOMEONE_ELSE, "other@innovaq.com"));
    }

    @AfterEach
    void clearContext() {
        SecurityContextHolder.clearContext();
    }

    private void loginAs(String email, String role) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                email, null, List.of(new SimpleGrantedAuthority("ROLE_" + role))));
    }

    private void serviceOwnedBy(Long ownerId) {
        ContractedService entity = new ContractedService(5L, "SRV-2026-001", "Test", LocalDate.of(2026, 10, 20));
        entity.setTakenByUserId(ownerId);
        when(repository.findById(SERVICE_ID)).thenReturn(Optional.of(entity));
    }

    @Test
    void ownerCanAct() {
        loginAs("me@innovaq.com", "EMPLOYEE");
        serviceOwnedBy(ME);

        assertThatCode(() -> service.requireOwnerOrAdmin(SERVICE_ID)).doesNotThrowAnyException();
    }

    @Test
    void anotherEmployeeCannotActAndTheMessageNamesTheOwner() {
        loginAs("me@innovaq.com", "EMPLOYEE");
        serviceOwnedBy(SOMEONE_ELSE);

        assertThatThrownBy(() -> service.requireOwnerOrAdmin(SERVICE_ID))
                .isInstanceOfSatisfying(ResponseStatusException.class, e -> {
                    assertThat(e.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
                    assertThat(e.getReason()).contains("other@innovaq.com");
                });
    }

    @Test
    void adminCanActOnAServiceOwnedBySomeoneElse() {
        loginAs("me@innovaq.com", "ADMIN");
        serviceOwnedBy(SOMEONE_ELSE);

        assertThatCode(() -> service.requireOwnerOrAdmin(SERVICE_ID)).doesNotThrowAnyException();
    }

    @Test
    void nobodyCanActOnAServiceWithoutOwner_notEvenAnAdmin() {
        loginAs("me@innovaq.com", "ADMIN");
        serviceOwnedBy(null);

        assertThatThrownBy(() -> service.requireOwnerOrAdmin(SERVICE_ID))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void unknownServiceGivesNotFound() {
        loginAs("me@innovaq.com", "ADMIN");
        when(repository.findById(SERVICE_ID)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.requireOwnerOrAdmin(SERVICE_ID))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    @Test
    void assignReplacesTheOwnerAndReturnsTheNewOwnersEmail() {
        serviceOwnedBy(SOMEONE_ELSE);
        when(userService.findActiveEmailById(ME)).thenReturn("me@innovaq.com");
        when(repository.saveAndFlush(any(ContractedService.class))).thenAnswer(call -> call.getArgument(0));

        ContractedServiceResponse response = service.assign(SERVICE_ID, ME);

        assertThat(response.takenByUserId()).isEqualTo(ME);
        assertThat(response.takenByEmail()).isEqualTo("me@innovaq.com");
    }

    @Test
    void assignToAnInactiveUserIsRejectedAndNothingIsSaved() {
        serviceOwnedBy(null);
        when(userService.findActiveEmailById(SOMEONE_ELSE)).thenThrow(
                new ResponseStatusException(HttpStatus.CONFLICT, "dado de baja"));

        assertThatThrownBy(() -> service.assign(SERVICE_ID, SOMEONE_ELSE))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
        org.mockito.Mockito.verify(repository, org.mockito.Mockito.never()).saveAndFlush(any());
    }
}
