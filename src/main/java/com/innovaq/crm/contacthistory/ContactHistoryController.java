package com.innovaq.crm.contacthistory;

import com.innovaq.crm.contacthistory.dto.ContactHistoryResponse;
import com.innovaq.crm.contacthistory.dto.CreateContactHistoryRequest;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/customers/{customerId}/contact-history")
@Tag(name = "Contact History")
public class ContactHistoryController {

    private final ContactHistoryService contactHistoryService;

    public ContactHistoryController(ContactHistoryService contactHistoryService) {
        this.contactHistoryService = contactHistoryService;
    }

    @PostMapping
    public ResponseEntity<ContactHistoryResponse> create(@PathVariable Long customerId,
                                                           @Valid @RequestBody CreateContactHistoryRequest request) {
        ContactHistoryResponse response = contactHistoryService.create(customerId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public List<ContactHistoryResponse> findByCustomerId(@PathVariable Long customerId) {
        return contactHistoryService.findByCustomerId(customerId);
    }
}
