package com.ainnovaq.crm.dispatches;

import com.ainnovaq.crm.contractedservices.ContractedServiceService;
import com.ainnovaq.crm.dispatches.dto.CreateDispatchRequest;
import com.ainnovaq.crm.dispatches.dto.DispatchResponse;
import com.ainnovaq.crm.shared.PagedResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.SortDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// No class-level @RequestMapping: the routes live under two different roots
// (/services/{serviceId}/... and /dispatches/{id}/...), so each method declares its full path.
@RestController
@Tag(name = "Dispatches")
public class DispatchController {

    private final DispatchService dispatchService;
    private final ContractedServiceService contractedServiceService;

    public DispatchController(DispatchService dispatchService, ContractedServiceService contractedServiceService) {
        this.dispatchService = dispatchService;
        this.contractedServiceService = contractedServiceService;
    }

    @PostMapping("/services/{serviceId}/dispatch")
    public ResponseEntity<DispatchResponse> dispatch(@PathVariable Long serviceId,
                                                       @Valid @RequestBody CreateDispatchRequest request) {
        // Sending the final documents is only for the service's owner (or an admin).
        contractedServiceService.requireOwnerOrAdmin(serviceId);
        DispatchResponse response = dispatchService.dispatch(serviceId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/services/{serviceId}/dispatches")
    public List<DispatchResponse> findByServiceId(@PathVariable Long serviceId) {
        return dispatchService.findByServiceId(serviceId);
    }

    /**
     * All dispatches, newest first, optionally only those of one customer (?customerId=).
     * Lives here and not in customers: a dispatch belongs to this module, and customers
     * must never depend on dispatches.
     */
    @GetMapping("/dispatches")
    public PagedResponse<DispatchResponse> findAll(
            @RequestParam(required = false) Long customerId,
            @SortDefault.SortDefaults({
                    @SortDefault(sort = "dispatchedAt", direction = Sort.Direction.DESC),
                    @SortDefault(sort = "id", direction = Sort.Direction.DESC)
            }) Pageable pageable) {
        return dispatchService.findAll(customerId, pageable);
    }

    /** Registers that the external entity answered. No body: the server sets the moment. */
    @PatchMapping("/dispatches/{id}/response-received")
    public DispatchResponse markResponseReceived(@PathVariable Long id) {
        return dispatchService.markResponseReceived(id);
    }
}
