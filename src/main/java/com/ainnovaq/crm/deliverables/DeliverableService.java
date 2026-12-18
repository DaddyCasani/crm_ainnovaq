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

        return PagedResponse.from(page, deliverable -> {
            ServiceReference service = services.get(deliverable.getServiceId());
            return DeliverableListItemResponse.from(deliverable, service.code(),
                    service.customerId(), customerNames.get(service.customerId()));
        });
    }

    @Transactional
    public DeliverableResponse create(Long serviceId, CreateDeliverableRequest request) {
        contractedServiceService.findById(serviceId);

        Deliverable deliverable = new Deliverable(serviceId, request.type(), request.fileName(), request.fileUrl());
        Deliverable saved = deliverableRepository.save(deliverable);
        return DeliverableResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public Long getServiceId(Long id) {
        return findEntityById(id).getServiceId();
    }

    @Transactional
    public DeliverableResponse update(Long id, UpdateDeliverableRequest request) {
        Deliverable deliverable = findEntityById(id);
        requireContentMutable(deliverable, "editar");
        deliverable.setType(request.type());
        deliverable.setFileName(request.fileName().trim());
        deliverable.setFileUrl(request.fileUrl().trim());
        return DeliverableResponse.from(deliverableRepository.saveAndFlush(deliverable));
    }

    @Transactional
    public void delete(Long id) {
        Deliverable deliverable = findEntityById(id);
        requireContentMutable(deliverable, "eliminar");
        deliverableRepository.delete(deliverable);
    }

    @Transactional(readOnly = true)
    public List<DeliverableResponse> findByServiceId(Long serviceId) {
        contractedServiceService.findById(serviceId);

        return deliverableRepository.findByServiceId(serviceId)
                .stream()
                .map(DeliverableResponse::from)
                .toList();
    }

    @Transactional
    public DeliverableResponse changeStatus(Long id, DeliverableStatus newStatus) {
        Deliverable deliverable = findEntityById(id);
        DeliverableStatus currentStatus = deliverable.getStatus();

        if (currentStatus == newStatus) {
            return DeliverableResponse.from(deliverable);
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

    @Transactional
    public void markAsSent(List<Long> ids) {
        for (Deliverable deliverable : deliverableRepository.findAllById(ids)) {
            DeliverableStatus status = deliverable.getStatus();
            if (status == DeliverableStatus.PENDING_GENERATION || status == DeliverableStatus.IN_REVIEW) {
                deliverable.setStatus(DeliverableStatus.SENT);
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

    private static String statusLabel(DeliverableStatus status) {
        return switch (status) {
            case PENDING_GENERATION -> "Pendiente de generación";
            case IN_REVIEW -> "En revisión";
            case SENT -> "Enviado";
            case SIGNED -> "Firmado";
        };
    }

    @Transactional(readOnly = true)
    public List<DeliverableResponse> findByIds(List<Long> ids) {
        return deliverableRepository.findAllById(ids)
                .stream()
                .map(DeliverableResponse::from)
                .toList();
    }
}
