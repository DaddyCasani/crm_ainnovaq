package com.innovaq.crm.contractedservices;

import com.innovaq.crm.contractedservices.dto.ContractedServiceResponse;
import com.innovaq.crm.contractedservices.dto.CreateContractedServiceRequest;
import com.innovaq.crm.customers.CustomerService;
import com.innovaq.crm.holidays.BusinessDayCalculator;
import com.innovaq.crm.shared.PagedResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.time.LocalDate;
import java.time.Year;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class ContractedServiceService {

    /**
     * Allowed status transitions (simple state machine). DELIVERED and CANCELLED
     * are terminal: nothing leaves them except staying the same (idempotent no-op,
     * handled separately below, not listed here).
     */
    private static final Map<ServiceStatus, Set<ServiceStatus>> ALLOWED_TRANSITIONS = new EnumMap<>(Map.of(
            ServiceStatus.IN_PROGRESS, EnumSet.of(ServiceStatus.READY_FOR_DELIVERY, ServiceStatus.CANCELLED),
            ServiceStatus.READY_FOR_DELIVERY, EnumSet.of(ServiceStatus.DELIVERED, ServiceStatus.CANCELLED),
            ServiceStatus.DELIVERED, EnumSet.noneOf(ServiceStatus.class),
            ServiceStatus.CANCELLED, EnumSet.noneOf(ServiceStatus.class)
    ));

    private static final int AT_RISK_BUSINESS_DAYS = 2;

    private final ContractedServiceRepository contractedServiceRepository;
    private final CustomerService customerService;
    private final BusinessDayCalculator businessDayCalculator;

    public ContractedServiceService(ContractedServiceRepository contractedServiceRepository,
                                     CustomerService customerService,
                                     BusinessDayCalculator businessDayCalculator) {
        this.contractedServiceRepository = contractedServiceRepository;
        this.customerService = customerService;
        this.businessDayCalculator = businessDayCalculator;
    }

    @Transactional
    public ContractedServiceResponse create(CreateContractedServiceRequest request) {
        customerService.findById(request.customerId()); // reuse existing 404 behavior

        String code = generateNextCode();
        LocalDate promisedDate = businessDayCalculator.calculateDueDate(
                LocalDate.now(), request.businessDaysToComplete());

        ContractedService contractedService = new ContractedService(
                request.customerId(),
                code,
                request.serviceName(),
                promisedDate
        );

        ContractedService saved = contractedServiceRepository.save(contractedService);
        return ContractedServiceResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public ContractedServiceResponse findById(Long id) {
        return ContractedServiceResponse.from(findEntityById(id));
    }

    @Transactional
    public ContractedServiceResponse changeStatus(Long id, ServiceStatus newStatus) {
        ContractedService contractedService = findEntityById(id);
        ServiceStatus currentStatus = contractedService.getStatus();

        if (currentStatus == newStatus) {
            return ContractedServiceResponse.from(contractedService); // idempotent no-op
        }

        if (!ALLOWED_TRANSITIONS.get(currentStatus).contains(newStatus)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Cannot change status from " + currentStatus + " to " + newStatus);
        }

        contractedService.setStatus(newStatus);
        ContractedService saved = contractedServiceRepository.saveAndFlush(contractedService);
        return ContractedServiceResponse.from(saved);
    }

    /** Used internally by the dispatch flow; reuses changeStatus so the transition rule isn't duplicated. */
    @Transactional
    public void markAsDelivered(Long id) {
        changeStatus(id, ServiceStatus.DELIVERED);
    }

    private ContractedService findEntityById(Long id) {
        return contractedServiceRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No contracted service found with id " + id));
    }

    @Transactional(readOnly = true)
    public PagedResponse<ContractedServiceResponse> findAll(ServiceStatus status, Long customerId, Pageable pageable) {
        Page<ContractedService> page;
        if (status != null && customerId != null) {
            page = contractedServiceRepository.findByStatusAndCustomerId(status, customerId, pageable);
        } else if (status != null) {
            page = contractedServiceRepository.findByStatus(status, pageable);
        } else if (customerId != null) {
            page = contractedServiceRepository.findByCustomerId(customerId, pageable);
        } else {
            page = contractedServiceRepository.findAll(pageable);
        }

        return PagedResponse.from(page, ContractedServiceResponse::from);
    }

    /** Builds e.g. "SRV-2026-001": prefix + current year + zero-padded count of services created this year. */
    private String generateNextCode() {
        String prefix = "SRV-" + Year.now() + "-";
        long countThisYear = contractedServiceRepository.countByCodeStartingWith(prefix);
        long nextNumber = countThisYear + 1;
        return prefix + String.format("%03d", nextNumber);
    }

    @Transactional(readOnly = true)
    public List<ContractedServiceResponse> findAtRisk() {
        LocalDate horizon = businessDayCalculator.calculateDueDate(LocalDate.now(), AT_RISK_BUSINESS_DAYS);
        return contractedServiceRepository.findByStatusInAndPromisedDateLessThanEqual(
                        EnumSet.of(ServiceStatus.IN_PROGRESS, ServiceStatus.READY_FOR_DELIVERY),
                        horizon)
                .stream()
                .map(ContractedServiceResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public Set<Long> findCustomerIdsContractedSince(Instant since) {
        return contractedServiceRepository.findDistinctCustomerIdsContractedSince(since);
    }
}
