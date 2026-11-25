package com.ainnovaq.crm.alerts;

import com.ainnovaq.crm.contacthistory.ContactHistoryService;
import com.ainnovaq.crm.contractedservices.ContractedServiceService;
import com.ainnovaq.crm.contractedservices.dto.ContractedServiceResponse;
import com.ainnovaq.crm.customers.CustomerService;
import com.ainnovaq.crm.customers.dto.CustomerResponse;
import com.ainnovaq.crm.dispatches.DispatchService;
import com.ainnovaq.crm.dispatches.dto.DispatchResponse;
import com.ainnovaq.crm.holidays.BusinessDayCalculator;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.Set;

/**
 * Cross-module "at risk" queries. Lives in its own module so customers does
 * not depend back on contacthistory/contractedservices (that would be a cycle:
 * those two already depend on customers).
 */
@Service
public class AlertsService {

    static final int INACTIVE_MONTHS = 6;
    static final int AT_RISK_BUSINESS_DAYS = 2;

    private final CustomerService customerService;
    private final ContactHistoryService contactHistoryService;
    private final ContractedServiceService contractedServiceService;
    private final DispatchService dispatchService;
    private final BusinessDayCalculator businessDayCalculator;
    private final Clock clock;

    public AlertsService(CustomerService customerService,
                         ContactHistoryService contactHistoryService,
                         ContractedServiceService contractedServiceService,
                         DispatchService dispatchService,
                         BusinessDayCalculator businessDayCalculator,
                         Clock clock) {
        this.clock = clock;
        this.customerService = customerService;
        this.contactHistoryService = contactHistoryService;
        this.contractedServiceService = contractedServiceService;
        this.dispatchService = dispatchService;
        this.businessDayCalculator = businessDayCalculator;
    }

    @Transactional(readOnly = true)
    public List<ContractedServiceResponse> findServicesAtRisk() {
        return contractedServiceService.findAtRisk(atRiskHorizon());
    }

    @Transactional(readOnly = true)
    public List<DispatchResponse> findDispatchesAtRisk() {
        return dispatchService.findAtRisk(atRiskHorizon());
    }

    /**
     * The single definition of "at risk" for deadline-based alerts: anything already
     * overdue or due within AT_RISK_BUSINESS_DAYS business days from today.
     */
    private LocalDate atRiskHorizon() {
        return businessDayCalculator.calculateDueDate(LocalDate.now(clock), AT_RISK_BUSINESS_DAYS);
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> findCustomersAtRisk() {
        var since = OffsetDateTime.now().minusMonths(INACTIVE_MONTHS).toInstant();
        Set<Long> contactedIds = contactHistoryService.findCustomerIdsContactedSince(since);
        Set<Long> contractedIds = contractedServiceService.findCustomerIdsContractedSince(since);

        return customerService.findActive().stream()
                .filter(customer -> !contactedIds.contains(customer.id()))
                .filter(customer -> !contractedIds.contains(customer.id()))
                .toList();
    }
}
