package com.ainnovaq.crm.contractedservices;

import com.ainnovaq.crm.auth.UserService;
import com.ainnovaq.crm.contractedservices.dto.ContractedServiceResponse;
import com.ainnovaq.crm.contractedservices.dto.CreateContractedServiceRequest;
import com.ainnovaq.crm.contractedservices.dto.ServiceReference;
import com.ainnovaq.crm.customers.CustomerService;
import com.ainnovaq.crm.holidays.BusinessDayCalculator;
import com.ainnovaq.crm.shared.PagedResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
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
        customerService.findById(request.customerId());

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
            return toResponse(contractedService);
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

    @Transactional
    public ContractedServiceResponse take(Long id) {

        String email = SecurityContextHolder.getContext().getAuthentication().getName();
        Long userId = userService.findIdByEmail(email);

        int updated = contractedServiceRepository.takeIfFree(id, userId, Instant.now());

        ContractedService current = findEntityById(id);
        if (updated == 0 && !userId.equals(current.getTakenByUserId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "This service was already taken by another user");
        }

        return ContractedServiceResponse.from(current, email);
    }

    @Transactional
    public void markAsDelivered(Long id) {
        changeStatus(id, ServiceStatus.DELIVERED);
    }

    private ContractedServiceResponse toResponse(ContractedService service) {
        return toResponse(service, takerEmails(List.of(service)));
    }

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
        return userService.findEmailsByIds(takerIds);
    }

    private ContractedService findEntityById(Long id) {
        return contractedServiceRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No contracted service found with id " + id));
    }

    @Transactional
    public ContractedServiceResponse assign(Long id, Long userId) {
        String email = userService.findActiveEmailById(userId);
        ContractedService service = findEntityById(id);
        service.setTakenByUserId(userId);
        return ContractedServiceResponse.from(contractedServiceRepository.saveAndFlush(service), email);
    }

    @Transactional(readOnly = true)
    public void requireOwnerOrAdmin(Long id) {
        ContractedService service = findEntityById(id);
        Long ownerId = service.getTakenByUserId();
        if (ownerId == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Este servicio no tiene responsable: tómalo (o pide a un admin que lo asigne) antes de continuar");
        }

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        boolean isAdmin = authentication.getAuthorities().stream()
                .anyMatch(authority -> "ROLE_ADMIN".equals(authority.getAuthority()));
        if (isAdmin || ownerId.equals(userService.findIdByEmail(authentication.getName()))) {
            return;
        }

        String ownerEmail = userService.findEmailsByIds(Set.of(ownerId)).get(ownerId);
        throw new ResponseStatusException(HttpStatus.CONFLICT,
                "Este servicio lo tiene asignado " + ownerEmail + ": solo su responsable o un admin puede hacerlo");
    }

    @Transactional(readOnly = true)
    public PagedResponse<ContractedServiceResponse> findAll(ServiceStatus status, Long customerId, boolean mine,
                                                              Pageable pageable) {

        Specification<ContractedService> filters = Specification.unrestricted();
        if (status != null) {
            filters = filters.and((root, query, cb) -> cb.equal(root.get("status"), status));
        }
        if (customerId != null) {
            filters = filters.and((root, query, cb) -> cb.equal(root.get("customerId"), customerId));
        }
        if (mine) {
            Long userId = userService.findIdByEmail(SecurityContextHolder.getContext().getAuthentication().getName());
            filters = filters.and((root, query, cb) -> cb.equal(root.get("takenByUserId"), userId));
        }
        Page<ContractedService> page = contractedServiceRepository.findAll(filters, pageable);

        Map<Long, String> emails = takerEmails(page.getContent());
        return PagedResponse.from(page, service -> toResponse(service, emails));
    }

    private String generateNextCode() {
        String prefix = "SRV-" + Year.now(clock) + "-";
        long countThisYear = contractedServiceRepository.countByCodeStartingWith(prefix);
        long nextNumber = countThisYear + 1;
        return prefix + String.format("%03d", nextNumber);
    }

    @Transactional(readOnly = true)
    public List<ContractedServiceResponse> findAtRisk(LocalDate horizon) {

        return toResponses(contractedServiceRepository.findByStatusInAndPromisedDateLessThanEqual(
                EnumSet.of(ServiceStatus.IN_PROGRESS, ServiceStatus.READY_FOR_DELIVERY),
                horizon));
    }

    @Transactional(readOnly = true)
    public List<Long> findIdsByCustomerId(Long customerId) {
        return contractedServiceRepository.findIdsByCustomerId(customerId);
    }

    @Transactional(readOnly = true)
    public Map<Long, ServiceReference> findReferencesByIds(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of();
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
