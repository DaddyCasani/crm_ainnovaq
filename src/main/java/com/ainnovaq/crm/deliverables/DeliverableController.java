package com.ainnovaq.crm.deliverables;

import com.ainnovaq.crm.contractedservices.ContractedServiceService;
import com.ainnovaq.crm.deliverables.dto.CreateDeliverableRequest;
import com.ainnovaq.crm.deliverables.dto.DeliverableListItemResponse;
import com.ainnovaq.crm.deliverables.dto.DeliverableResponse;
import com.ainnovaq.crm.deliverables.dto.UpdateDeliverableRequest;
import com.ainnovaq.crm.deliverables.dto.UpdateDeliverableStatusRequest;
import com.ainnovaq.crm.shared.PagedResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.SortDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * No class-level prefix on purpose: creating/listing is nested under a service
 * (/services/{serviceId}/deliverables) but changing the status addresses the
 * deliverable directly (/deliverables/{id}/status), so each method declares
 * its full path.
 */
@RestController
@Tag(name = "Deliverables")
public class DeliverableController {

    private final DeliverableService deliverableService;
    private final ContractedServiceService contractedServiceService;

    public DeliverableController(DeliverableService deliverableService,
                                   ContractedServiceService contractedServiceService) {
        this.deliverableService = deliverableService;
        this.contractedServiceService = contractedServiceService;
    }

    @PostMapping("/services/{serviceId}/deliverables")
    public ResponseEntity<DeliverableResponse> create(@PathVariable Long serviceId,
                                                        @Valid @RequestBody CreateDeliverableRequest request) {
        contractedServiceService.requireOwnerOrAdmin(serviceId);
        DeliverableResponse response = deliverableService.create(serviceId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/services/{serviceId}/deliverables")
    public List<DeliverableResponse> findByServiceId(@PathVariable Long serviceId) {
        return deliverableService.findByServiceId(serviceId);
    }

    /**
     * Every deliverable of every service, newest first, optionally one status (?status=). Feeds
     * the pipeline board: one call per column, each with its own totalElements for the counter.
     */
    @GetMapping("/deliverables")
    public PagedResponse<DeliverableListItemResponse> findAll(
            @RequestParam(required = false) DeliverableStatus status,
            @SortDefault.SortDefaults({
                    @SortDefault(sort = "uploadedAt", direction = Sort.Direction.DESC),
                    @SortDefault(sort = "id", direction = Sort.Direction.DESC)
            }) Pageable pageable) {
        return deliverableService.findAll(status, pageable);
    }

    @PatchMapping("/deliverables/{id}")
    public DeliverableResponse update(@PathVariable Long id,
                                        @Valid @RequestBody UpdateDeliverableRequest request) {
        contractedServiceService.requireOwnerOrAdmin(deliverableService.getServiceId(id));
        return deliverableService.update(id, request);
    }

    @DeleteMapping("/deliverables/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) {
        contractedServiceService.requireOwnerOrAdmin(deliverableService.getServiceId(id));
        deliverableService.delete(id);
    }

    @PatchMapping("/deliverables/{id}/status")
    public DeliverableResponse changeStatus(@PathVariable Long id,
                                              @Valid @RequestBody UpdateDeliverableStatusRequest request) {
        contractedServiceService.requireOwnerOrAdmin(deliverableService.getServiceId(id));
        return deliverableService.changeStatus(id, request.status());
    }
}
