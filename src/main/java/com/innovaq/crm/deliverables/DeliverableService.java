package com.innovaq.crm.deliverables;

import com.innovaq.crm.contractedservices.ContractedServiceService;
import com.innovaq.crm.deliverables.dto.CreateDeliverableRequest;
import com.innovaq.crm.deliverables.dto.DeliverableResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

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

    public DeliverableService(DeliverableRepository deliverableRepository,
                               ContractedServiceService contractedServiceService) {
        this.deliverableRepository = deliverableRepository;
        this.contractedServiceService = contractedServiceService;
    }

    @Transactional
    public DeliverableResponse create(Long serviceId, CreateDeliverableRequest request) {
        contractedServiceService.findById(serviceId); // reuse existing 404 behavior; status not checked yet

        Deliverable deliverable = new Deliverable(serviceId, request.type(), request.fileName(), request.fileUrl());
        Deliverable saved = deliverableRepository.save(deliverable);
        return DeliverableResponse.from(saved);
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
        Deliverable deliverable = deliverableRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No deliverable found with id " + id));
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
