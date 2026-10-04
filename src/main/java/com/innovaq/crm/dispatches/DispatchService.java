package com.innovaq.crm.dispatches;

import com.innovaq.crm.contractedservices.ContractedServiceService;
import com.innovaq.crm.contractedservices.ServiceStatus;
import com.innovaq.crm.contractedservices.dto.ContractedServiceResponse;
import com.innovaq.crm.deliverables.DeliverableService;
import com.innovaq.crm.deliverables.dto.DeliverableResponse;
import com.innovaq.crm.dispatches.dto.CreateDispatchRequest;
import com.innovaq.crm.dispatches.dto.DispatchResponse;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class DispatchService {

    private final DispatchRepository dispatchRepository;
    private final ContractedServiceService contractedServiceService;
    private final DeliverableService deliverableService;
    private final DispatchEmailSender dispatchEmailSender;

    public DispatchService(DispatchRepository dispatchRepository,
                            ContractedServiceService contractedServiceService,
                            DeliverableService deliverableService,
                            DispatchEmailSender dispatchEmailSender) {
        this.dispatchRepository = dispatchRepository;
        this.contractedServiceService = contractedServiceService;
        this.deliverableService = deliverableService;
        this.dispatchEmailSender = dispatchEmailSender;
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
        String body = buildEmailBody(sentDocuments, request.driveFolderUrl());
        dispatchEmailSender.send(request.recipientEmail(), subject, body);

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
        Dispatch saved = dispatchRepository.save(dispatchEntity);

        contractedServiceService.markAsDelivered(serviceId);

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

    private String buildEmailBody(List<SentDocument> sentDocuments, String driveFolderUrl) {
        StringBuilder body = new StringBuilder("Documentos adjuntos:\n");
        for (SentDocument document : sentDocuments) {
            body.append("- ").append(document.fileName()).append('\n');
        }
        if (driveFolderUrl != null) {
            body.append("\nCarpeta de Drive: ").append(driveFolderUrl);
        }
        return body.toString();
    }
}
