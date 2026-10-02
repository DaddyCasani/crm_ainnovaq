package com.innovaq.crm.deliverables;

import com.innovaq.crm.contractedservices.ContractedServiceService;
import com.innovaq.crm.deliverables.dto.CreateDeliverableRequest;
import com.innovaq.crm.deliverables.dto.DeliverableResponse;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class DeliverableService {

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
}
