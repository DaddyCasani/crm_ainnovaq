package com.innovaq.crm.dispatches;

import com.innovaq.crm.dispatches.dto.CreateDispatchRequest;
import com.innovaq.crm.dispatches.dto.DispatchResponse;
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
@RequestMapping("/services/{serviceId}")
@Tag(name = "Dispatches")
public class DispatchController {

    private final DispatchService dispatchService;

    public DispatchController(DispatchService dispatchService) {
        this.dispatchService = dispatchService;
    }

    @PostMapping("/dispatch")
    public ResponseEntity<DispatchResponse> dispatch(@PathVariable Long serviceId,
                                                       @Valid @RequestBody CreateDispatchRequest request) {
        DispatchResponse response = dispatchService.dispatch(serviceId, request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/dispatches")
    public List<DispatchResponse> findByServiceId(@PathVariable Long serviceId) {
        return dispatchService.findByServiceId(serviceId);
    }
}
