package com.innovaq.crm.contractedservices;

import com.innovaq.crm.auth.UserService;
import com.innovaq.crm.contractedservices.dto.ContractedServiceResponse;
import com.innovaq.crm.contractedservices.dto.CreateContractedServiceRequest;
import com.innovaq.crm.contractedservices.dto.ServiceReference;
import com.innovaq.crm.customers.CustomerService;
import com.innovaq.crm.holidays.BusinessDayCalculator;
import com.innovaq.crm.shared.PagedResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.Year;
import java.util.Collection;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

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

    private final ContractedServiceRepository contractedServiceRepository;
    private final CustomerService customerService;
    private final BusinessDayCalculator businessDayCalculator;
    private final UserService userService;
    private final Clock clock;

    public ContractedServiceService(ContractedServiceRepository contractedServiceRepository,
                                     CustomerService customerService,
                                     BusinessDayCalculator businessDayCalculator,
                                     UserService userService,
                                     Clock clock) {
        this.contractedServiceRepository = contractedServiceRepository;
        this.customerService = customerService;
        this.businessDayCalculator = businessDayCalculator;
        this.userService = userService;
        this.clock = clock;
    }

    @Transactional
    public ContractedServiceResponse create(CreateContractedServiceRequest request) {
        customerService.findById(request.customerId()); // reuse existing 404 behavior

        String code = generateNextCode();
        LocalDate promisedDate = businessDayCalculator.calculateDueDate(
                LocalDate.now(clock), request.businessDaysToComplete());

        ContractedService contractedService = new ContractedService(
                request.customerId(),
                code,
                request.serviceName(),
                promisedDate
        );

        ContractedService saved = contractedServiceRepository.save(contractedService);
        return toResponse(saved);
    }

    @Transactional(readOnly = true)
    public ContractedServiceResponse findById(Long id) {
        return toResponse(findEntityById(id));
    }

    /** Same labels the UI shows, so the 409 message reads naturally to the user. */
    private static String statusLabel(ServiceStatus status) {
        return switch (status) {
            case IN_PROGRESS -> "En proceso";
            case READY_FOR_DELIVERY -> "Por despachar";
            case DELIVERED -> "Entregado";
            case CANCELLED -> "Cancelado";
        };
    }

    @Transactional
    public ContractedServiceResponse changeStatus(Long id, ServiceStatus newStatus) {
        ContractedService contractedService = findEntityById(id);
        ServiceStatus currentStatus = contractedService.getStatus();

        if (currentStatus == newStatus) {
            return toResponse(contractedService); // idempotent no-op
        }

        if (!ALLOWED_TRANSITIONS.get(currentStatus).contains(newStatus)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede cambiar el estado del servicio de \"" + statusLabel(currentStatus)
                            + "\" a \"" + statusLabel(newStatus) + "\"");
        }

        contractedService.setStatus(newStatus);
        ContractedService saved = contractedServiceRepository.saveAndFlush(contractedService);
        return toResponse(saved);
    }

    /**
     * The authenticated user takes the service. Not allowed to steal: if
     * someone else already took it, 409. Taking a service you already took is
     * a no-op (200), like the other idempotent PATCH endpoints. Works in any
     * status (no extra rules requested).
     */
    @Transactional
    public ContractedServiceResponse take(Long id) {
        // Same pattern as dispatchedBy: the JWT filter put the email in the SecurityContext.
        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        Long userId = userService.findIdByEmail(email);

        int updated = contractedServiceRepository.takeIfFree(id, userId, Instant.now());

        ContractedService current = findEntityById(id); // 404 if the service doesn't exist
        if (updated == 0 && !userId.equals(current.getTakenByUserId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This service was already taken by another user");
        }
        // If we got here the service is mine, so the taker's email is already
        // known (it is the authenticated user's): no extra lookup needed.
        return ContractedServiceResponse.from(current, email);
    }

    /** Used internally by the dispatch flow; reuses changeStatus so the transition rule isn't duplicated. */
    @Transactional
    public void markAsDelivered(Long id) {
        changeStatus(id, ServiceStatus.DELIVERED);
    }

    /** One service -> response. Costs one extra query only when someone has taken it. */
    private ContractedServiceResponse toResponse(ContractedService service) {
        return toResponse(service, takerEmails(List.of(service)));
    }

    /** Many services -> responses with a SINGLE user lookup for the whole list (no N+1). */
    private List<ContractedServiceResponse> toResponses(List<ContractedService> services) {
        Map<Long, String> emails = takerEmails(services);
        return services.stream().map(service -> toResponse(service, emails)).toList();
    }

    private ContractedServiceResponse toResponse(ContractedService service, Map<Long, String> emailsById) {
        Long takerId = service.getTakenByUserId();
        return ContractedServiceResponse.from(service, takerId == null ? null : emailsById.get(takerId));
    }

    private Map<Long, String> takerEmails(Collection<ContractedService> services) {
        Set<Long> takerIds = services.stream()
                .map(ContractedService::getTakenByUserId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        return userService.findEmailsByIds(takerIds); // empty set -> no query at all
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

        // Look up all takers of this page at once, then map each row with that shared map.
        Map<Long, String> emails = takerEmails(page.getContent());
        return PagedResponse.from(page, service -> toResponse(service, emails));
    }

    /** Builds e.g. "SRV-2026-001": prefix + current year + zero-padded count of services created this year. */
    private String generateNextCode() {
        String prefix = "SRV-" + Year.now(clock) + "-";
        long countThisYear = contractedServiceRepository.countByCodeStartingWith(prefix);
        long nextNumber = countThisYear + 1;
        return prefix + String.format("%03d", nextNumber);
    }

    @Transactional(readOnly = true)
    public List<ContractedServiceResponse> findAtRisk(LocalDate horizon) {
        // "At risk" means promisedDate <= horizon. The horizon (today + N business days) is
        // decided in ONE place, AlertsService, so every alert uses the same rule.
        return toResponses(contractedServiceRepository.findByStatusInAndPromisedDateLessThanEqual(
                EnumSet.of(ServiceStatus.IN_PROGRESS, ServiceStatus.READY_FOR_DELIVERY),
                horizon));
    }

    /**
     * Public API for other modules (dispatches): the ids of every service of a customer, so they
     * can filter their own tables by customer without touching this module's repository.
     * An unknown customer simply has no services (empty list, no 404), like GET /services?customerId=.
     */
    @Transactional(readOnly = true)
    public List<Long> findIdsByCustomerId(Long customerId) {
        return contractedServiceRepository.findIdsByCustomerId(customerId);
    }

    /**
     * Public API for other modules (deliverables): id -> {code, customerId} for a whole batch in
     * ONE query (WHERE id IN (...)), so a page of 20 deliverables needs 1 lookup, not 20.
     * Unknown ids are simply absent from the map.
     */
    @Transactional(readOnly = true)
    public Map<Long, ServiceReference> findReferencesByIds(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of(); // skip the query: "IN ()" has nothing to look for
        }
        return contractedServiceRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(
                        ContractedService::getId,
                        service -> new ServiceReference(service.getId(), service.getCustomerId(), service.getCode())));
    }

    @Transactional(readOnly = true)
    public Set<Long> findCustomerIdsContractedSince(Instant since) {
        return contractedServiceRepository.findDistinctCustomerIdsContractedSince(since);
    }
}
