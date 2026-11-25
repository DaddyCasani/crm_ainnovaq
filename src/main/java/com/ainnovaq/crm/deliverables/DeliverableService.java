package com.ainnovaq.crm.deliverables;

import com.ainnovaq.crm.contractedservices.ContractedServiceService;
import com.ainnovaq.crm.contractedservices.dto.ServiceReference;
import com.ainnovaq.crm.customers.CustomerService;
import com.ainnovaq.crm.deliverables.dto.CreateDeliverableRequest;
import com.ainnovaq.crm.deliverables.dto.DeliverableListItemResponse;
import com.ainnovaq.crm.deliverables.dto.DeliverableResponse;
import com.ainnovaq.crm.deliverables.dto.UpdateDeliverableRequest;
import com.ainnovaq.crm.shared.PagedResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class DeliverableService {

    /**
     * Moves a person may make by hand (same pattern as ContractedServiceService's
     * state machine). SENT is deliberately not a valid target here: only the
     * dispatch flow can set it. SIGNED is terminal.
     */
    private static final Map<DeliverableStatus, Set<DeliverableStatus>> MANUAL_TRANSITIONS =
            new EnumMap<>(Map.of(
                    DeliverableStatus.PENDING_GENERATION, EnumSet.of(DeliverableStatus.IN_REVIEW),
                    DeliverableStatus.IN_REVIEW, EnumSet.of(DeliverableStatus.PENDING_GENERATION),
                    DeliverableStatus.SENT, EnumSet.of(DeliverableStatus.SIGNED),
                    DeliverableStatus.SIGNED, EnumSet.noneOf(DeliverableStatus.class)
            ));

    private final DeliverableRepository deliverableRepository;
    private final ContractedServiceService contractedServiceService;
    private final CustomerService customerService;

    public DeliverableService(DeliverableRepository deliverableRepository,
                               ContractedServiceService contractedServiceService,
                               CustomerService customerService) {
        this.deliverableRepository = deliverableRepository;
        this.contractedServiceService = contractedServiceService;
        this.customerService = customerService;
    }

    /**
     * Deliverables of ALL services (optionally one status), each with its service code and
     * customer name. A deliverable only knows its serviceId, so the extra data comes from the
     * other modules' public services in BATCHES: one lookup for the services of the whole page,
     * one for the customers' names. Total = 4 queries (page, count, services, customers) however
     * big the page is; asking one by one would be 1 + 2N.
     */
    @Transactional(readOnly = true)
    public PagedResponse<DeliverableListItemResponse> findAll(DeliverableStatus status, Pageable pageable) {
        Page<Deliverable> page = (status == null)
                ? deliverableRepository.findAll(pageable)
                : deliverableRepository.findByStatus(status, pageable);

        Set<Long> serviceIds = page.getContent().stream()
                .map(Deliverable::getServiceId)
                .collect(Collectors.toSet());
        Map<Long, ServiceReference> services = contractedServiceService.findReferencesByIds(serviceIds);

        Set<Long> customerIds = services.values().stream()
                .map(ServiceReference::customerId)
                .collect(Collectors.toSet());
        Map<Long, String> customerNames = customerService.findLegalNamesByIds(customerIds);

        // Every deliverable has a service and every service a customer (foreign keys), so both
        // lookups always find their row.
        return PagedResponse.from(page, deliverable -> {
            ServiceReference service = services.get(deliverable.getServiceId());
            return DeliverableListItemResponse.from(deliverable, service.code(),
                    service.customerId(), customerNames.get(service.customerId()));
        });
    }

    @Transactional
    public DeliverableResponse create(Long serviceId, CreateDeliverableRequest request) {
        contractedServiceService.findById(serviceId); // reuse existing 404 behavior; status not checked yet

        Deliverable deliverable = new Deliverable(serviceId, request.type(), request.fileName(), request.fileUrl());
        Deliverable saved = deliverableRepository.save(deliverable);
        return DeliverableResponse.from(saved);
    }

    /**
     * The service this deliverable belongs to. Used by the controller to apply the same
     * owner-or-admin rule as marking ready / dispatching, without other modules touching
     * the Deliverable entity.
     */
    @Transactional(readOnly = true)
    public Long getServiceId(Long id) {
        return findEntityById(id).getServiceId();
    }

    /**
     * Rename, change type or replace the Drive link. Only while the file has not gone out
     * (PENDING_GENERATION / IN_REVIEW): SENT and SIGNED are a record of what the client received.
     */
    @Transactional
    public DeliverableResponse update(Long id, UpdateDeliverableRequest request) {
        Deliverable deliverable = findEntityById(id);
        requireContentMutable(deliverable, "editar");
        deliverable.setType(request.type());
        deliverable.setFileName(request.fileName().trim());
        deliverable.setFileUrl(request.fileUrl().trim());
        return DeliverableResponse.from(deliverableRepository.saveAndFlush(deliverable));
    }

    /**
     * Removes a deliverable that has not been dispatched yet. SENT / SIGNED stay: they are
     * what went out in an email.
     */
    @Transactional
    public void delete(Long id) {
        Deliverable deliverable = findEntityById(id);
        requireContentMutable(deliverable, "eliminar");
        deliverableRepository.delete(deliverable);
    }

    @Transactional(readOnly = true)
    public List<DeliverableResponse> findByServiceId(Long serviceId) {
        contractedServiceService.findById(serviceId); // 404 instead of ambiguous empty list

        return deliverableRepository.findByServiceId(serviceId)
                .stream()
                .map(DeliverableResponse::from)
                .toList();
    }

    /**
     * Manual status change. Allowed moves: PENDING_GENERATION <-> IN_REVIEW
     * (the backwards step is "review rejected, regenerate") and SENT -> SIGNED.
     * SENT can never be set here: it is assigned automatically when the
     * deliverable goes out in a dispatch, so "SENT" always has a Dispatch behind
     * it. SIGNED is terminal. Asking for the state it already has is a no-op.
     */
    @Transactional
    public DeliverableResponse changeStatus(Long id, DeliverableStatus newStatus) {
        Deliverable deliverable = findEntityById(id);
        DeliverableStatus currentStatus = deliverable.getStatus();

        if (currentStatus == newStatus) {
            return DeliverableResponse.from(deliverable); // idempotent no-op
        }

        if (newStatus == DeliverableStatus.SENT) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "El estado \"" + statusLabel(DeliverableStatus.SENT)
                            + "\" se asigna automáticamente al despachar el entregable");
        }

        if (!MANUAL_TRANSITIONS.get(currentStatus).contains(newStatus)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede cambiar el estado del entregable de \"" + statusLabel(currentStatus)
                            + "\" a \"" + statusLabel(newStatus) + "\"");
        }

        deliverable.setStatus(newStatus);
        return DeliverableResponse.from(deliverableRepository.saveAndFlush(deliverable));
    }

    /**
     * Called by the dispatch flow once deliverables go out in a dispatch. Default
     * propagation (REQUIRED) on purpose: this joins DispatchService's open
     * transaction, so the SENT change commits or rolls back together with the
     * Dispatch row and the service's DELIVERED status. Never REQUIRES_NEW here.
     * Only moves PENDING_GENERATION / IN_REVIEW forward; a deliverable that is
     * already SENT or SIGNED is left untouched (SIGNED must never go backwards).
     */
    @Transactional
    public void markAsSent(List<Long> ids) {
        for (Deliverable deliverable : deliverableRepository.findAllById(ids)) {
            DeliverableStatus status = deliverable.getStatus();
            if (status == DeliverableStatus.PENDING_GENERATION || status == DeliverableStatus.IN_REVIEW) {
                deliverable.setStatus(DeliverableStatus.SENT); // dirty checking writes it at commit
            }
        }
    }

    private Deliverable findEntityById(Long id) {
        return deliverableRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No deliverable found with id " + id));
    }

    private static void requireContentMutable(Deliverable deliverable, String action) {
        DeliverableStatus status = deliverable.getStatus();
        if (status == DeliverableStatus.SENT || status == DeliverableStatus.SIGNED) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede " + action + " un entregable que ya fue enviado o firmado.");
        }
    }

    /** Same labels the UI will show, so the 409 messages read naturally to the user. */
    private static String statusLabel(DeliverableStatus status) {
        return switch (status) {
            case PENDING_GENERATION -> "Pendiente de generación";
            case IN_REVIEW -> "En revisión";
            case SENT -> "Enviado";
            case SIGNED -> "Firmado";
        };
    }

    /**
     * Exposed for other modules (DispatchService) to resolve deliverable ids into
     * DTOs without touching DeliverableRepository or the Deliverable entity directly.
     * Ids that don't exist are silently absent from the result -- the caller is
     * responsible for checking the returned size against the requested ids.
     */
    @Transactional(readOnly = true)
    public List<DeliverableResponse> findByIds(List<Long> ids) {
        return deliverableRepository.findAllById(ids)
                .stream()
                .map(DeliverableResponse::from)
                .toList();
    }
}
