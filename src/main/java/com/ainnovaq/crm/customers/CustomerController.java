package com.ainnovaq.crm.customers;

import com.ainnovaq.crm.audit.dto.AuditLogResponse;
import com.ainnovaq.crm.customers.dto.ChangeStatusRequest;
import com.ainnovaq.crm.customers.dto.CreateCustomerRequest;
import com.ainnovaq.crm.customers.dto.CustomerResponse;
import com.ainnovaq.crm.customers.dto.UpdateCustomerRequest;
import com.ainnovaq.crm.shared.PagedResponse;
import io.swagger.v3.oas.annotations.Operation;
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

import java.util.List;

@RestController
@RequestMapping("/customers")
@Tag(name = "Customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @PostMapping
    public ResponseEntity<CustomerResponse> create(@Valid @RequestBody CreateCustomerRequest request) {
        CustomerResponse response = customerService.create(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public PagedResponse<CustomerResponse> findAll(@RequestParam(required = false) Boolean active,
                                                     Pageable pageable) {
        return customerService.findAll(active, pageable);
    }

    @GetMapping("/{id}")
    public CustomerResponse findById(@PathVariable Long id) {
        return customerService.findById(id);
    }

    @PatchMapping("/{id}")
    public CustomerResponse update(@PathVariable Long id, @Valid @RequestBody UpdateCustomerRequest request) {
        return customerService.update(id, request);
    }

    @PatchMapping("/{id}/status")
    public CustomerResponse changeStatus(@PathVariable Long id, @Valid @RequestBody ChangeStatusRequest request) {
        return customerService.changeStatus(id, request);
    }

    @GetMapping("/{id}/audit-log")
    @Operation(tags = {"Audit"})
    public List<AuditLogResponse> findAuditLog(@PathVariable Long id) {
        return customerService.findAuditLog(id);
    }
}
