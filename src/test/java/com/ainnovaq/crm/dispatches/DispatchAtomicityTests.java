package com.ainnovaq.crm.dispatches;

import com.ainnovaq.crm.contractedservices.ContractedServiceService;
import com.ainnovaq.crm.contractedservices.ServiceStatus;
import com.ainnovaq.crm.contractedservices.dto.CreateContractedServiceRequest;
import com.ainnovaq.crm.deliverables.DeliverableService;
import com.ainnovaq.crm.deliverables.DeliverableStatus;
import com.ainnovaq.crm.deliverables.DeliverableType;
import com.ainnovaq.crm.deliverables.dto.CreateDeliverableRequest;
import com.ainnovaq.crm.deliverables.dto.DeliverableResponse;
import com.ainnovaq.crm.dispatches.dto.CreateDispatchRequest;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.ArgumentMatchers.nullable;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;

/**
 * Proves that DispatchService.dispatch() is atomic: the Dispatch row, the
 * deliverables -> SENT change and the service -> DELIVERED change either all
 * persist or none does.
 *
 * IMPORTANT: this class is deliberately NOT @Transactional. If the test ran
 * inside its own transaction, the rollback we want to observe would be hidden
 * (everything would live in one big test transaction). Here every service call
 * opens and closes its own real transaction, exactly like in production.
 *
 * It runs against the dev database, so every row it creates is deleted in
 * {@link #cleanUp()}.
 */
@SpringBootTest
class DispatchAtomicityTests {

    private static final long CUSTOMER_ID = 2L; // existing customer in the dev database

    @Autowired
    private DispatchService dispatchService;

    @Autowired
    private DeliverableService deliverableService;

    @Autowired
    private DispatchRepository dispatchRepository;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    // Spy = the real bean, but we can force individual methods to fail.
    @MockitoSpyBean
    private ContractedServiceService contractedServiceService;

    @MockitoSpyBean
    private DispatchEmailSender dispatchEmailSender;

    @Value("${app.public-base-url}")
    private String publicBaseUrl;

    private Long serviceId;
    private List<Long> deliverableIds;

    @BeforeEach
    void setUp() {
        // DispatchService reads the logged-in user's email from the SecurityContext.
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("atomicity-test@ainnovaq.com", null, List.of()));

        serviceId = contractedServiceService.create(
                new CreateContractedServiceRequest(CUSTOMER_ID, "Atomicity test service", 5)).id();

        DeliverableResponse inReview = deliverableService.create(serviceId, new CreateDeliverableRequest(
                DeliverableType.CAD_PLAN, "atomicity-a.dwg", "https://drive.google.com/file/d/atomicity-a"));
        deliverableService.changeStatus(inReview.id(), DeliverableStatus.IN_REVIEW);

        DeliverableResponse pending = deliverableService.create(serviceId, new CreateDeliverableRequest(
                DeliverableType.OTHER, "atomicity-b.zip", "https://drive.google.com/file/d/atomicity-b"));

        deliverableIds = List.of(inReview.id(), pending.id());

        contractedServiceService.changeStatus(serviceId, ServiceStatus.READY_FOR_DELIVERY);
    }

    @AfterEach
    void cleanUp() {
        SecurityContextHolder.clearContext();
        // Order matters: dispatches reference the service with ON DELETE RESTRICT;
        // deliverables go away by themselves (ON DELETE CASCADE).
        jdbcTemplate.update("DELETE FROM dispatches WHERE service_id = ?", serviceId);
        jdbcTemplate.update("DELETE FROM contracted_services WHERE id = ?", serviceId);
    }

    @Test
    void successfulDispatchPersistsEverythingTogether() {
        // Control test: without a forced failure the three changes DO persist,
        // so the rollback test below cannot pass "by accident".
        dispatchService.dispatch(serviceId, request());

        List<Dispatch> dispatches = dispatchRepository.findByServiceIdOrderByDispatchedAtDesc(serviceId);
        assertThat(dispatches).hasSize(1);
        assertThat(deliverableStatuses()).containsOnly(DeliverableStatus.SENT);
        assertThat(contractedServiceService.findById(serviceId).status()).isEqualTo(ServiceStatus.DELIVERED);

        // The email carries OUR tracking link, never the raw Drive link.
        ArgumentCaptor<String> body = ArgumentCaptor.forClass(String.class);
        verify(dispatchEmailSender).send(eq("cliente@prueba.com"), anyString(), body.capture(), isNull());
        assertThat(body.getValue())
                .contains(publicBaseUrl + "/r/" + dispatches.get(0).getTrackingToken())
                .doesNotContain("drive.google.com");
    }

    @Test
    void failureAfterMarkAsSentRollsBackEverything() {
        // markAsSent() has already run when this fails (it is the last call in dispatch()).
        doThrow(new IllegalStateException("forced failure for the atomicity test"))
                .when(contractedServiceService).markAsDelivered(anyLong());

        assertThatThrownBy(() -> dispatchService.dispatch(serviceId, request()))
                .isInstanceOf(IllegalStateException.class);

        // Nothing leaked out of the failed transaction:
        assertThat(dispatchRepository.findByServiceIdOrderByDispatchedAtDesc(serviceId)).isEmpty();
        assertThat(deliverableStatuses())
                .containsExactlyInAnyOrder(DeliverableStatus.IN_REVIEW, DeliverableStatus.PENDING_GENERATION);
        assertThat(contractedServiceService.findById(serviceId).status())
                .isEqualTo(ServiceStatus.READY_FOR_DELIVERY);

        // The email is sent last, so a failure in any database step means NO email went out.
        verify(dispatchEmailSender, never()).send(anyString(), anyString(), anyString(), nullable(String.class));
    }

    private CreateDispatchRequest request() {
        return new CreateDispatchRequest(
                "cliente@prueba.com", "https://drive.google.com/drive/folders/atomicity", deliverableIds, null);
    }

    private List<DeliverableStatus> deliverableStatuses() {
        return deliverableService.findByServiceId(serviceId).stream()
                .map(DeliverableResponse::status)
                .toList();
    }
}
