package com.ainnovaq.crm.dispatches;

import com.ainnovaq.crm.contractedservices.ContractedServiceService;
import com.ainnovaq.crm.contractedservices.ServiceStatus;
import com.ainnovaq.crm.contractedservices.dto.ContractedServiceResponse;
import com.ainnovaq.crm.deliverables.DeliverableService;
import com.ainnovaq.crm.deliverables.dto.DeliverableResponse;
import com.ainnovaq.crm.dispatches.dto.CreateDispatchRequest;
import com.ainnovaq.crm.dispatches.dto.DispatchResponse;
import com.ainnovaq.crm.holidays.BusinessDayCalculator;
import com.ainnovaq.crm.shared.PagedResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class DispatchService {

    private final DispatchRepository dispatchRepository;
    private final ContractedServiceService contractedServiceService;
    private final DeliverableService deliverableService;
    private final DispatchEmailSender dispatchEmailSender;
    private final BusinessDayCalculator businessDayCalculator;
    private final Clock clock;
    private final String publicBaseUrl;

    public DispatchService(DispatchRepository dispatchRepository,
                            ContractedServiceService contractedServiceService,
                            DeliverableService deliverableService,
                            DispatchEmailSender dispatchEmailSender,
                            BusinessDayCalculator businessDayCalculator,
                            Clock clock,
                            @Value("${app.public-base-url}") String publicBaseUrl) {
        this.clock = clock;
        this.dispatchRepository = dispatchRepository;
        this.contractedServiceService = contractedServiceService;
        this.deliverableService = deliverableService;
        this.dispatchEmailSender = dispatchEmailSender;
        this.businessDayCalculator = businessDayCalculator;
        this.publicBaseUrl = publicBaseUrl;
    }

    @Transactional
    public DispatchResponse dispatch(Long serviceId, CreateDispatchRequest request) {
        ContractedServiceResponse service = contractedServiceService.findById(serviceId);

        if (service.status() != ServiceStatus.READY_FOR_DELIVERY) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede despachar un servicio que no está listo para entrega "
                            + "(status actual: " + service.status() + ")");
        }

        List<DeliverableResponse> deliverables = deliverableService.findByIds(request.deliverableIds());
        if (deliverables.size() != request.deliverableIds().size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "One or more deliverableIds do not exist");
        }
        boolean allBelongToService = deliverables.stream()
                .allMatch(deliverable -> deliverable.serviceId().equals(serviceId));
        if (!allBelongToService) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "One or more deliverableIds do not belong to service " + serviceId);
        }

        List<SentDocument> sentDocuments = deliverables.stream()
                .map(deliverable -> new SentDocument(deliverable.id(), deliverable.fileName()))
                .toList();

        String subject = "Entrega de documentos - " + service.code();

        Dispatch dispatchEntity = new Dispatch(
                serviceId,
                request.recipientEmail(),
                subject,
                request.driveFolderUrl(),
                sentDocuments,
                DispatchStatus.SENT
        );

        dispatchEntity.setDispatchedBy(SecurityContextHolder.getContext().getAuthentication().getName());

        if (request.responseDeadlineDays() != null) {
            dispatchEntity.setResponseDeadlineDate(
                    businessDayCalculator.calculateDueDate(LocalDate.now(clock), request.responseDeadlineDays()));
        }
        Dispatch saved = dispatchRepository.save(dispatchEntity);

        deliverableService.markAsSent(request.deliverableIds());
        contractedServiceService.markAsDelivered(serviceId);

        String body = buildEmailBody(sentDocuments, saved);
        dispatchEmailSender.send(request.recipientEmail(), subject, body, request.senderEmail());

        return DispatchResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<DispatchResponse> findByServiceId(Long serviceId) {
        contractedServiceService.findById(serviceId);

        return dispatchRepository.findByServiceIdOrderByDispatchedAtDesc(serviceId)
                .stream()
                .map(DispatchResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public PagedResponse<DispatchResponse> findAll(Long customerId, Pageable pageable) {
        Page<Dispatch> page;
        if (customerId == null) {
            page = dispatchRepository.findAll(pageable);
        } else {
            List<Long> serviceIds = contractedServiceService.findIdsByCustomerId(customerId);

            page = serviceIds.isEmpty()
                    ? Page.empty(pageable)
                    : dispatchRepository.findByServiceIdIn(serviceIds, pageable);
        }
        return PagedResponse.from(page, DispatchResponse::from);
    }

    @Transactional
    public DispatchResponse markResponseReceived(Long id) {
        Dispatch existing = dispatchRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No dispatch found with id " + id));

        if (existing.getResponseDeadlineDate() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Este despacho no tiene plazo de respuesta externo, no hay respuesta que registrar");
        }

        dispatchRepository.markResponseReceived(id, Instant.now());

        return DispatchResponse.from(dispatchRepository.findById(id).orElseThrow());
    }

    @Transactional(readOnly = true)
    public List<DispatchResponse> findAtRisk(LocalDate horizon) {
        return dispatchRepository.findWithResponseDeadlineOnOrBefore(horizon)
                .stream()
                .map(DispatchResponse::from)
                .toList();
    }

    @Transactional
    public String registerAccessAndGetDestination(String rawToken) {
        UUID token = parseToken(rawToken);
        Dispatch dispatchEntity = dispatchRepository.findByTrackingToken(token)
                .orElseThrow(DispatchService::trackingLinkNotFound);

        String destination = dispatchEntity.getDriveFolderUrl();
        if (destination == null) {

            throw trackingLinkNotFound();
        }

        dispatchRepository.markFirstAccess(token, Instant.now());
        return destination;
    }

    private UUID parseToken(String rawToken) {
        try {
            return UUID.fromString(rawToken);
        } catch (IllegalArgumentException e) {
            throw trackingLinkNotFound();
        }
    }

    private static ResponseStatusException trackingLinkNotFound() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "El enlace no existe o ya no está disponible");
    }

    private String buildEmailBody(List<SentDocument> sentDocuments, Dispatch savedDispatch) {
        StringBuilder body = new StringBuilder("Documentos adjuntos:\n");
        for (SentDocument document : sentDocuments) {
            body.append("- ").append(document.fileName()).append('\n');
        }
        if (savedDispatch.getDriveFolderUrl() != null) {
            body.append("\nAccede a tus documentos: ")
                    .append(trackingLink(savedDispatch.getTrackingToken()));
        }
        return body.toString();
    }

    private String trackingLink(UUID trackingToken) {
        String baseUrl = publicBaseUrl.endsWith("/")
                ? publicBaseUrl.substring(0, publicBaseUrl.length() - 1)
                : publicBaseUrl;
        return baseUrl + "/r/" + trackingToken;
    }
}
