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

    /**
     * Touches two tables (dispatches + contracted_services), so it MUST be
     * transactional: if saving the Dispatch failed after the service's status
     * was already changed to DELIVERED, we'd end up with a service marked as
     * delivered with no record of what was ever sent. @Transactional makes
     * Spring roll back both changes together if anything fails.
     */
    @Transactional
    public DispatchResponse dispatch(Long serviceId, CreateDispatchRequest request) {
        ContractedServiceResponse service = contractedServiceService.findById(serviceId); // 404 if missing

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
        // The JWT filter already put the logged-in user's email into the
        // SecurityContext for this request; getName() returns that email
        // (it's the "username" our JwtAuthenticationFilter set as principal).
        dispatchEntity.setDispatchedBy(SecurityContextHolder.getContext().getAuthentication().getName());

        // Optional external deadline (SUNARP, municipality...). Same calculator and same "today"
        // as ContractedServiceService.create(); no days in the request = null = not applicable.
        if (request.responseDeadlineDays() != null) {
            dispatchEntity.setResponseDeadlineDate(
                    businessDayCalculator.calculateDueDate(LocalDate.now(clock), request.responseDeadlineDays()));
        }
        Dispatch saved = dispatchRepository.save(dispatchEntity);

        // Same transaction as the Dispatch save above: all three changes
        // (dispatch row, deliverables -> SENT, service -> DELIVERED) succeed or fail together.
        deliverableService.markAsSent(request.deliverableIds());
        contractedServiceService.markAsDelivered(serviceId);

        // The email goes LAST on purpose. Sending an email cannot be rolled back, so it must
        // happen only after every database write above succeeded: if any of them throws, the
        // client never receives an email about a dispatch that does not exist.
        // (It still runs before the commit itself; see the technical debt notes.)
        String body = buildEmailBody(sentDocuments, saved);
        dispatchEmailSender.send(request.recipientEmail(), subject, body, request.senderEmail());

        return DispatchResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<DispatchResponse> findByServiceId(Long serviceId) {
        contractedServiceService.findById(serviceId); // 404 instead of ambiguous empty list

        return dispatchRepository.findByServiceIdOrderByDispatchedAtDesc(serviceId)
                .stream()
                .map(DispatchResponse::from)
                .toList();
    }

    /**
     * Dispatches of ALL services, optionally only those of one customer. A dispatch only knows its
     * serviceId, so the customer filter asks the contractedservices module (through its public
     * service, never its repository) for that customer's service ids first. A customer with no
     * services, or an unknown one, gives an empty page (no 404), like GET /services?customerId=.
     */
    @Transactional(readOnly = true)
    public PagedResponse<DispatchResponse> findAll(Long customerId, Pageable pageable) {
        Page<Dispatch> page;
        if (customerId == null) {
            page = dispatchRepository.findAll(pageable);
        } else {
            List<Long> serviceIds = contractedServiceService.findIdsByCustomerId(customerId);
            // Skip the query when there is nothing to match: an empty IN () is pointless work.
            page = serviceIds.isEmpty()
                    ? Page.empty(pageable)
                    : dispatchRepository.findByServiceIdIn(serviceIds, pageable);
        }
        return PagedResponse.from(page, DispatchResponse::from);
    }

    /**
     * Registers that the external entity (SUNARP, municipality...) answered this dispatch.
     * Only the FIRST registration counts: marking it again changes nothing and returns the
     * dispatch as it was (idempotent 200). A dispatch with no external deadline has nothing
     * to be answered, so it cannot be marked.
     */
    @Transactional
    public DispatchResponse markResponseReceived(Long id) {
        Dispatch existing = dispatchRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No dispatch found with id " + id));

        if (existing.getResponseDeadlineDate() == null) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Este despacho no tiene plazo de respuesta externo, no hay respuesta que registrar");
        }

        // Returns 0 when it was already registered: fine, we just return the stored state.
        dispatchRepository.markResponseReceived(id, Instant.now());

        // The bulk UPDATE cleared the persistence context, so this reads the fresh row.
        return DispatchResponse.from(dispatchRepository.findById(id).orElseThrow());
    }

    /**
     * Dispatches waiting on an external entity whose response deadline is overdue or on/before
     * the given horizon. The horizon is chosen by the caller (AlertsService) so all alerts share
     * one definition of "at risk".
     */
    @Transactional(readOnly = true)
    public List<DispatchResponse> findAtRisk(LocalDate horizon) {
        return dispatchRepository.findWithResponseDeadlineOnOrBefore(horizon)
                .stream()
                .map(DispatchResponse::from)
                .toList();
    }

    /**
     * Resolves a tracking link: records the FIRST access (later ones change nothing)
     * and returns the URL to redirect to. Anything that cannot lead to a redirect
     * (malformed token, unknown token, dispatch without a Drive URL) gives the SAME
     * 404, so whoever probes tokens blindly cannot tell those cases apart.
     */
    @Transactional
    public String registerAccessAndGetDestination(String rawToken) {
        UUID token = parseToken(rawToken);
        Dispatch dispatchEntity = dispatchRepository.findByTrackingToken(token)
                .orElseThrow(DispatchService::trackingLinkNotFound);

        String destination = dispatchEntity.getDriveFolderUrl();
        if (destination == null) {
            // Nothing was actually delivered through this link: do not count it as an access.
            throw trackingLinkNotFound();
        }

        // Returns 0 when it was already set (a previous access): that is fine, just ignore it.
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

    /**
     * The email never contains the Drive URL itself: it carries our tracking link,
     * which records the first access and then redirects to Drive. The link is only
     * included when the dispatch HAS a Drive URL (otherwise /r/{token} would be a 404).
     */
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
