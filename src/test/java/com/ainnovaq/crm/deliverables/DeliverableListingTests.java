package com.ainnovaq.crm.deliverables;

import com.ainnovaq.crm.contractedservices.ContractedServiceService;
import com.ainnovaq.crm.contractedservices.dto.ContractedServiceResponse;
import com.ainnovaq.crm.contractedservices.dto.CreateContractedServiceRequest;
import com.ainnovaq.crm.customers.CustomerService;
import com.ainnovaq.crm.deliverables.dto.CreateDeliverableRequest;
import com.ainnovaq.crm.deliverables.dto.DeliverableListItemResponse;
import com.ainnovaq.crm.deliverables.dto.DeliverableResponse;
import com.ainnovaq.crm.shared.PagedResponse;
import jakarta.persistence.EntityManagerFactory;
import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

/**
 * GET /deliverables: each item must carry the service code and customer name of ITS deliverable,
 * the status filter must filter, the order must be newest first, and, the point of the batch
 * lookups, the number of SQL statements must not grow with the page size (no N+1).
 *
 * Runs against the dev database: everything it creates is deleted afterwards.
 */
@SpringBootTest
class DeliverableListingTests {

    // Existing customers in the dev database.
    private static final long CUSTOMER_A = 2L;
    private static final long CUSTOMER_B = 3L;

    private static final Sort NEWEST_FIRST = Sort.by(Sort.Order.desc("uploadedAt"), Sort.Order.desc("id"));

    @Autowired
    private DeliverableService deliverableService;

    @Autowired
    private ContractedServiceService contractedServiceService;

    @Autowired
    private CustomerService customerService;

    @Autowired
    private EntityManagerFactory entityManagerFactory;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final List<Long> createdServiceIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        entityManagerFactory.unwrap(SessionFactory.class).getStatistics().setStatisticsEnabled(false);
        for (Long serviceId : createdServiceIds) {
            // deliverables are deleted by the ON DELETE CASCADE of their service
            jdbcTemplate.update("DELETE FROM contracted_services WHERE id = ?", serviceId);
        }
    }

    @Test
    void eachItemCarriesTheServiceCodeAndCustomerNameOfItsOwnDeliverable() {
        ContractedServiceResponse serviceOfA = newService(CUSTOMER_A);
        ContractedServiceResponse serviceOfB = newService(CUSTOMER_B);
        DeliverableResponse ofA = newDeliverable(serviceOfA.id());
        DeliverableResponse ofB = newDeliverable(serviceOfB.id());

        PagedResponse<DeliverableListItemResponse> page =
                deliverableService.findAll(null, PageRequest.of(0, 100, NEWEST_FIRST));

        DeliverableListItemResponse itemOfA = find(page, ofA.id());
        DeliverableListItemResponse itemOfB = find(page, ofB.id());
        assertThat(itemOfA.serviceCode()).isEqualTo(serviceOfA.code());
        assertThat(itemOfA.customerId()).isEqualTo(CUSTOMER_A);
        assertThat(itemOfA.customerName()).isEqualTo(customerService.findById(CUSTOMER_A).legalName());
        assertThat(itemOfB.serviceCode()).isEqualTo(serviceOfB.code());
        assertThat(itemOfB.customerId()).isEqualTo(CUSTOMER_B);
        assertThat(itemOfB.customerName()).isEqualTo(customerService.findById(CUSTOMER_B).legalName());
        assertThat(itemOfA.fileName()).isEqualTo(ofA.fileName());
    }

    @Test
    void statusFilterReturnsOnlyDeliverablesInThatStatus() {
        long serviceId = newService(CUSTOMER_A).id();
        DeliverableResponse pending = newDeliverable(serviceId);
        DeliverableResponse inReview = newDeliverable(serviceId);
        deliverableService.changeStatus(inReview.id(), DeliverableStatus.IN_REVIEW);
        Pageable all = PageRequest.of(0, 100, NEWEST_FIRST);

        PagedResponse<DeliverableListItemResponse> reviewColumn =
                deliverableService.findAll(DeliverableStatus.IN_REVIEW, all);
        PagedResponse<DeliverableListItemResponse> pendingColumn =
                deliverableService.findAll(DeliverableStatus.PENDING_GENERATION, all);

        assertThat(reviewColumn.content()).extracting(DeliverableListItemResponse::status)
                .containsOnly(DeliverableStatus.IN_REVIEW);
        assertThat(ids(reviewColumn)).contains(inReview.id()).doesNotContain(pending.id());
        assertThat(pendingColumn.content()).extracting(DeliverableListItemResponse::status)
                .containsOnly(DeliverableStatus.PENDING_GENERATION);
        assertThat(ids(pendingColumn)).contains(pending.id()).doesNotContain(inReview.id());
        // the column counter is totalElements, so it must match what the filter matched
        assertThat(reviewColumn.totalElements()).isEqualTo(reviewColumn.content().size());
    }

    @Test
    void withoutStatusItListsEveryStatusNewestFirst() {
        long serviceId = newService(CUSTOMER_A).id();
        DeliverableResponse older = newDeliverable(serviceId);
        DeliverableResponse newer = newDeliverable(serviceId);
        deliverableService.changeStatus(older.id(), DeliverableStatus.IN_REVIEW);

        List<Long> ids = ids(deliverableService.findAll(null, PageRequest.of(0, 100, NEWEST_FIRST)));

        assertThat(ids).contains(older.id(), newer.id());
        assertThat(ids.indexOf(newer.id())).isLessThan(ids.indexOf(older.id()));
    }

    @Test
    void queryCountDoesNotGrowWithThePageSize() {
        // 12 services, one deliverable each, alternating customers: a page of 3 spans 3 services
        // and a page of 12 spans 12. One-by-one lookups would cost far more for the big page.
        for (int i = 0; i < 12; i++) {
            newDeliverable(newService(i % 2 == 0 ? CUSTOMER_A : CUSTOMER_B).id());
        }
        Statistics statistics = entityManagerFactory.unwrap(SessionFactory.class).getStatistics();
        statistics.setStatisticsEnabled(true);

        long before = statistics.getPrepareStatementCount();
        PagedResponse<DeliverableListItemResponse> small = deliverableService.findAll(
                DeliverableStatus.PENDING_GENERATION, PageRequest.of(0, 3, NEWEST_FIRST));
        long smallPageStatements = statistics.getPrepareStatementCount() - before;

        before = statistics.getPrepareStatementCount();
        PagedResponse<DeliverableListItemResponse> big = deliverableService.findAll(
                DeliverableStatus.PENDING_GENERATION, PageRequest.of(0, 12, NEWEST_FIRST));
        long bigPageStatements = statistics.getPrepareStatementCount() - before;

        assertThat(small.content()).hasSize(3);
        assertThat(big.content()).hasSize(12);
        assertThat(bigPageStatements).isEqualTo(smallPageStatements);
        // page + count + services + customers
        assertThat(bigPageStatements).isLessThanOrEqualTo(4);
    }

    private ContractedServiceResponse newService(long customerId) {
        ContractedServiceResponse service = contractedServiceService.create(
                new CreateContractedServiceRequest(customerId, "Listing test service", 5));
        createdServiceIds.add(service.id());
        return service;
    }

    private DeliverableResponse newDeliverable(long serviceId) {
        return deliverableService.create(serviceId, new CreateDeliverableRequest(
                DeliverableType.OTHER, "listing-test.pdf", "https://drive.google.com/file/d/listing-test"));
    }

    private DeliverableListItemResponse find(PagedResponse<DeliverableListItemResponse> page, long id) {
        return page.content().stream().filter(item -> item.id().equals(id)).findFirst().orElseThrow();
    }

    private List<Long> ids(PagedResponse<DeliverableListItemResponse> page) {
        return page.content().stream().map(DeliverableListItemResponse::id).toList();
    }
}
