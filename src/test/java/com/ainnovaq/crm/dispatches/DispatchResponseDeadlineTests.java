package com.ainnovaq.crm.dispatches;

import com.ainnovaq.crm.alerts.AlertsService;
import com.ainnovaq.crm.contractedservices.ContractedServiceService;
import com.ainnovaq.crm.contractedservices.ServiceStatus;
import com.ainnovaq.crm.contractedservices.dto.CreateContractedServiceRequest;
import com.ainnovaq.crm.deliverables.DeliverableService;
import com.ainnovaq.crm.deliverables.DeliverableType;
import com.ainnovaq.crm.deliverables.dto.CreateDeliverableRequest;
import com.ainnovaq.crm.dispatches.dto.CreateDispatchRequest;
import com.ainnovaq.crm.dispatches.dto.DispatchResponse;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
class DispatchResponseDeadlineTests {

    private static final long CUSTOMER_ID = 2L;

    @TestConfiguration
    static class FixedClockConfig {
        @Bean
        @Primary
        Clock fixedClock() {
            return Clock.fixed(Instant.parse("2026-10-07T17:00:00Z"), ZoneId.of("America/Lima"));
        }
    }

    @Autowired
    private DispatchService dispatchService;

    @Autowired
    private ContractedServiceService contractedServiceService;

    @Autowired
    private DeliverableService deliverableService;

    @Autowired
    private AlertsService alertsService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final List<Long> createdServiceIds = new ArrayList<>();

    @BeforeEach
    void setUp() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("deadline-test@ainnovaq.com", null, List.of()));
    }

    @AfterEach
    void cleanUp() {
        SecurityContextHolder.clearContext();
        for (Long serviceId : createdServiceIds) {

            jdbcTemplate.update("DELETE FROM dispatches WHERE service_id = ?", serviceId);
            jdbcTemplate.update("DELETE FROM contracted_services WHERE id = ?", serviceId);
        }
    }

    @Test
    void deadlineSkipsSundaysAndHolidays() {
        DispatchResponse dispatch = dispatchWithDays(15);

        assertThat(dispatch.responseDeadlineDate()).isEqualTo(LocalDate.of(2026, 10, 26));
    }

    @Test
    void dispatchWithoutDeadlineKeepsNullAndNeverShowsInAtRisk() {
        DispatchResponse withoutDeadline = dispatchWithDays(null);

        assertThat(withoutDeadline.responseDeadlineDate()).isNull();
        assertThat(atRiskIds()).doesNotContain(withoutDeadline.id());
    }

    @Test
    void overdueAndBoundaryDispatchesShowInAtRiskButFutureOnesDoNot() {
        DispatchResponse withDeadline = dispatchWithDays(15);
        DispatchResponse withoutDeadline = dispatchWithDays(null);

        assertThat(atRiskIds()).doesNotContain(withDeadline.id(), withoutDeadline.id());

        setDeadline(withDeadline.id(), LocalDate.of(2026, 10, 1));
        assertThat(atRiskIds()).contains(withDeadline.id()).doesNotContain(withoutDeadline.id());

        setDeadline(withDeadline.id(), LocalDate.of(2026, 10, 10));
        assertThat(atRiskIds()).contains(withDeadline.id());

        setDeadline(withDeadline.id(), LocalDate.of(2026, 10, 12));
        assertThat(atRiskIds()).doesNotContain(withDeadline.id());
    }

    @Test
    void registeringTheResponseTakesTheDispatchOutOfAtRiskAndKeepsTheFirstMoment() throws InterruptedException {
        DispatchResponse dispatch = dispatchWithDays(15);
        setDeadline(dispatch.id(), LocalDate.of(2026, 10, 1));
        assertThat(atRiskIds()).contains(dispatch.id());
        assertThat(dispatch.responseReceivedAt()).isNull();

        DispatchResponse first = dispatchService.markResponseReceived(dispatch.id());

        assertThat(first.responseReceivedAt()).isNotNull();
        assertThat(atRiskIds()).doesNotContain(dispatch.id());

        Thread.sleep(20);
        DispatchResponse second = dispatchService.markResponseReceived(dispatch.id());
        assertThat(second.responseReceivedAt()).isEqualTo(first.responseReceivedAt());
    }

    @Test
    void dispatchWithoutExternalDeadlineCannotBeMarkedAsAnswered() {
        DispatchResponse withoutDeadline = dispatchWithDays(null);

        assertThatThrownBy(() -> dispatchService.markResponseReceived(withoutDeadline.id()))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
    }

    @Test
    void markingAnUnknownDispatchGivesNotFound() {
        assertThatThrownBy(() -> dispatchService.markResponseReceived(999_999_999L))
                .isInstanceOfSatisfying(ResponseStatusException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }

    private DispatchResponse dispatchWithDays(Integer responseDeadlineDays) {
        Long serviceId = contractedServiceService.create(
                new CreateContractedServiceRequest(CUSTOMER_ID, "Deadline test service", 5)).id();
        createdServiceIds.add(serviceId);

        Long deliverableId = deliverableService.create(serviceId, new CreateDeliverableRequest(
                DeliverableType.OTHER, "deadline-test.pdf", "https://drive.google.com/file/d/deadline-test")).id();
        contractedServiceService.changeStatus(serviceId, ServiceStatus.READY_FOR_DELIVERY);

        return dispatchService.dispatch(serviceId, new CreateDispatchRequest(
                "sunarp@prueba.com", "https://drive.google.com/drive/folders/deadline-test",
                List.of(deliverableId), responseDeadlineDays));
    }

    private void setDeadline(Long dispatchId, LocalDate date) {
        jdbcTemplate.update("UPDATE dispatches SET response_deadline_date = ? WHERE id = ?", date, dispatchId);
    }

    private List<Long> atRiskIds() {
        return alertsService.findDispatchesAtRisk().stream().map(DispatchResponse::id).toList();
    }
}
