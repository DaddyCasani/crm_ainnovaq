package com.ainnovaq.crm.contractedservices;

import com.ainnovaq.crm.contractedservices.dto.AssignServiceRequest;
import com.ainnovaq.crm.contractedservices.dto.ContractedServiceResponse;
import com.ainnovaq.crm.contractedservices.dto.CreateContractedServiceRequest;
import com.ainnovaq.crm.contractedservices.dto.UpdateServiceStatusRequest;
import com.ainnovaq.crm.shared.PagedResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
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
                                                              @RequestParam(defaultValue = "false") boolean mine,
                                                              Pageable pageable) {
        return contractedServiceService.findAll(status, customerId, mine, pageable);
    }

    @GetMapping("/{id}")
    public ContractedServiceResponse findById(@PathVariable Long id) {
        return contractedServiceService.findById(id);
    }

    @PatchMapping("/{id}/status")
    public ContractedServiceResponse changeStatus(@PathVariable Long id,
                                                    @Valid @RequestBody UpdateServiceStatusRequest request) {

        contractedServiceService.requireOwnerOrAdmin(id);
        return contractedServiceService.changeStatus(id, request.status());
    }

    @PatchMapping("/{id}/assign")
    @PreAuthorize("hasRole('ADMIN')")
    public ContractedServiceResponse assign(@PathVariable Long id, @Valid @RequestBody AssignServiceRequest request) {
        return contractedServiceService.assign(id, request.userId());
    }

    @PatchMapping("/{id}/take")
    public ContractedServiceResponse take(@PathVariable Long id) {
        return contractedServiceService.take(id);
    }
}
