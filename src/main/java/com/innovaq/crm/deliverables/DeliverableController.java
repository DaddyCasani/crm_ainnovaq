package com.innovaq.crm.deliverables;

import com.innovaq.crm.deliverables.dto.CreateDeliverableRequest;
import com.innovaq.crm.deliverables.dto.DeliverableResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/services/{serviceId}/deliverables")
@Tag(name = "Deliverables")
public class DeliverableController {

    private final DeliverableService deliverableService;

    public DeliverableController(DeliverableService deliverableService) {
        this.deliverableService = deliverableService;
    }

    @PostMapping
    public ResponseEntity<DeliverableResponse> create(@PathVariable Long serviceId,
                                                        @Valid @RequestBody CreateDeliverableRequest request) {
        DeliverableResponse response = deliverableService.create(serviceId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping
    public List<DeliverableResponse> findByServiceId(@PathVariable Long serviceId) {
        return deliverableService.findByServiceId(serviceId);
    }
}
