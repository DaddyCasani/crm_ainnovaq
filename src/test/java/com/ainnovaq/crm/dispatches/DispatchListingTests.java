package com.ainnovaq.crm.dispatches;

import com.ainnovaq.crm.contractedservices.ContractedServiceService;
import com.ainnovaq.crm.contractedservices.ServiceStatus;
import com.ainnovaq.crm.contractedservices.dto.CreateContractedServiceRequest;
import com.ainnovaq.crm.deliverables.DeliverableService;
import com.ainnovaq.crm.deliverables.DeliverableType;
import com.ainnovaq.crm.deliverables.dto.CreateDeliverableRequest;
import com.ainnovaq.crm.dispatches.dto.CreateDispatchRequest;
import com.ainnovaq.crm.dispatches.dto.DispatchResponse;
import com.ainnovaq.crm.shared.PagedResponse;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * GET /dispatches?customerId= : the customer filter must return only the dispatches of that
 * customer's services (a dispatch only knows its serviceId), newest first, and an unknown
 * customer must give an empty page, not an error.
 *
 * Runs against the dev database: everything it creates is deleted afterwards.
 */
@SpringBootTest
class DispatchListingTests {

    // Existing customers in the dev database.
    private static final long CUSTOMER_A = 2L;
    private static final long CUSTOMER_B = 3L;

    private static final Pageable NEWEST_FIRST = PageRequest.of(0, 100,
            Sort.by(Sort.Order.desc("dispatchedAt"), Sort.Order.desc("id")));

    @Autowired
    private DispatchService dispatchService;

    @Autowired
    private ContractedServiceService contractedServiceService;

    @Autowired
    private DeliverableService deliverableService;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final List<Long> createdServiceIds = new ArrayList<>();

    @BeforeEach
    void setUp() {
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken("listing-test@ainnovaq.com", null, List.of()));
    }

    @AfterEach
    void cleanUp() {
        SecurityContextHolder.clearContext();
        for (Long serviceId : createdServiceIds) {
            // dispatches reference the service with ON DELETE RESTRICT; deliverables cascade.
            jdbcTemplate.update("DELETE FROM dispatches WHERE service_id = ?", serviceId);
            jdbcTemplate.update("DELETE FROM contracted_services WHERE id = ?", serviceId);
        }
    }

    @Test
    void customerFilterReturnsOnlyThatCustomersDispatchesNewestFirst() {
        DispatchResponse firstOfA = dispatchFor(CUSTOMER_A);
        DispatchResponse ofB = dispatchFor(CUSTOMER_B);
        DispatchResponse secondOfA = dispatchFor(CUSTOMER_A);

        List<Long> idsOfA = ids(dispatchService.findAll(CUSTOMER_A, NEWEST_FIRST));
        List<Long> idsOfB = ids(dispatchService.findAll(CUSTOMER_B, NEWEST_FIRST));

        assertThat(idsOfA).contains(firstOfA.id(), secondOfA.id()).doesNotContain(ofB.id());
        assertThat(idsOfB).contains(ofB.id()).doesNotContain(firstOfA.id(), secondOfA.id());
        // Newest first: the one created last comes before the one created first.
        assertThat(idsOfA.indexOf(secondOfA.id())).isLessThan(idsOfA.indexOf(firstOfA.id()));
    }

    @Test
    void withoutCustomerFilterItListsDispatchesOfEveryCustomer() {
        DispatchResponse ofA = dispatchFor(CUSTOMER_A);
        DispatchResponse ofB = dispatchFor(CUSTOMER_B);

        assertThat(ids(dispatchService.findAll(null, NEWEST_FIRST))).contains(ofA.id(), ofB.id());
    }

    @Test
    void responsesExposeTheTrackingTokenStoredForEachDispatch() {
        DispatchResponse first = dispatchFor(CUSTOMER_A);
        DispatchResponse second = dispatchFor(CUSTOMER_A);

        // Each dispatch has its own token, and it is the one saved in the database
        // (the same one the email's /r/{token} link carries).
        assertThat(first.trackingToken()).isNotNull().isNotEqualTo(second.trackingToken());
        String stored = jdbcTemplate.queryForObject(
                "SELECT tracking_token::text FROM dispatches WHERE id = ?", String.class, first.id());
        assertThat(first.trackingToken().toString()).isEqualTo(stored);

        // The listing (what the frontend reads) carries it too.
        DispatchResponse listed = dispatchService.findAll(CUSTOMER_A, NEWEST_FIRST).content().stream()
                .filter(dispatch -> dispatch.id().equals(first.id()))
                .findFirst()
                .orElseThrow();
        assertThat(listed.trackingToken()).isEqualTo(first.trackingToken());
    }

    @Test
    void unknownCustomerGivesAnEmptyPageInsteadOfAnError() {
        PagedResponse<DispatchResponse> page = dispatchService.findAll(999_999_999L, NEWEST_FIRST);

        assertThat(page.content()).isEmpty();
        assertThat(page.totalElements()).isZero();
    }

    private DispatchResponse dispatchFor(long customerId) {
        Long serviceId = contractedServiceService.create(
                new CreateContractedServiceRequest(customerId, "Listing test service", 5)).id();
        createdServiceIds.add(serviceId);

        Long deliverableId = deliverableService.create(serviceId, new CreateDeliverableRequest(
                DeliverableType.OTHER, "listing-test.pdf", "https://drive.google.com/file/d/listing-test")).id();
        contractedServiceService.changeStatus(serviceId, ServiceStatus.READY_FOR_DELIVERY);

        return dispatchService.dispatch(serviceId, new CreateDispatchRequest(
                "cliente@prueba.com", "https://drive.google.com/drive/folders/listing-test",
                List.of(deliverableId), null));
    }

    private List<Long> ids(PagedResponse<DispatchResponse> page) {
        return page.content().stream().map(DispatchResponse::id).toList();
    }
}
