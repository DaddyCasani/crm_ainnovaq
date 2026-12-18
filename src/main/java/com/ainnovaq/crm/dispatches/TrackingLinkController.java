package com.ainnovaq.crm.dispatches;

import io.swagger.v3.oas.annotations.Hidden;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

@RestController
@Hidden
public class TrackingLinkController {

    private final DispatchService dispatchService;

    public TrackingLinkController(DispatchService dispatchService) {
        this.dispatchService = dispatchService;
    }

    @GetMapping("/r/{token}")
    public ResponseEntity<Void> redirect(@PathVariable String token) {
        String destination = dispatchService.registerAccessAndGetDestination(token);
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, destination)
                .build();
    }
}
