package com.innovaq.crm.alerts;

import com.innovaq.crm.contacthistory.ContactHistoryService;
import com.innovaq.crm.contractedservices.ContractedServiceService;
import com.innovaq.crm.contractedservices.dto.ContractedServiceResponse;
import com.innovaq.crm.customers.CustomerService;
import com.innovaq.crm.customers.dto.CustomerResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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

    private final CustomerService customerService;
    private final ContactHistoryService contactHistoryService;
    private final ContractedServiceService contractedServiceService;

    public AlertsService(CustomerService customerService,
                         ContactHistoryService contactHistoryService,
                         ContractedServiceService contractedServiceService) {
        this.customerService = customerService;
        this.contactHistoryService = contactHistoryService;
        this.contractedServiceService = contractedServiceService;
    }

    @Transactional(readOnly = true)
    public List<ContractedServiceResponse> findServicesAtRisk() {
        return contractedServiceService.findAtRisk();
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
