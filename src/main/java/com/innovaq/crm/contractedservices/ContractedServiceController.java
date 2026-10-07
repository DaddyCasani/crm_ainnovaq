package com.innovaq.crm.contractedservices;

import com.innovaq.crm.contractedservices.dto.ContractedServiceResponse;
import com.innovaq.crm.contractedservices.dto.CreateContractedServiceRequest;
import com.innovaq.crm.contractedservices.dto.UpdateServiceStatusRequest;
import com.innovaq.crm.shared.PagedResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/services")
@Tag(name = "Contracted Services")
public class ContractedServiceController {

    private final ContractedServiceService contractedServiceService;

    public ContractedServiceController(ContractedServiceService contractedServiceService) {
        this.contractedServiceService = contractedServiceService;
    }

    @PostMapping
    public ResponseEntity<ContractedServiceResponse> create(@Valid @RequestBody CreateContractedServiceRequest request) {
        ContractedServiceResponse response = contractedServiceService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public PagedResponse<ContractedServiceResponse> findAll(@RequestParam(required = false) ServiceStatus status,
                                                              @RequestParam(required = false) Long customerId,
                                                              Pageable pageable) {
        return contractedServiceService.findAll(status, customerId, pageable);
    }

    @GetMapping("/{id}")
    public ContractedServiceResponse findById(@PathVariable Long id) {
        return contractedServiceService.findById(id);
    }

    @PatchMapping("/{id}/status")
    public ContractedServiceResponse changeStatus(@PathVariable Long id,
                                                    @Valid @RequestBody UpdateServiceStatusRequest request) {
        return contractedServiceService.changeStatus(id, request.status());
    }

    /** No body: who takes it is always the authenticated user, never a client-supplied id. */
    @PatchMapping("/{id}/take")
    public ContractedServiceResponse take(@PathVariable Long id) {
        return contractedServiceService.take(id);
    }
}
