package com.ainnovaq.crm.dispatches;

import io.swagger.v3.oas.annotations.Hidden;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

/**
 * PUBLIC endpoint (no JWT): it is the link the client clicks in the email. It is
 * opened in SecurityConfig for this single route only. The token in the URL is
 * the only "credential": an unguessable UUID v4.
 *
 * It lives in its own controller (not in DispatchController) because that one is
 * mapped under /services/{serviceId} and all of that is protected.
 */
@RestController
@Hidden // internal redirect, not part of the API documented in Swagger
public class TrackingLinkController {

    private final DispatchService dispatchService;

    public TrackingLinkController(DispatchService dispatchService) {
        this.dispatchService = dispatchService;
    }

    /**
     * The token is received as a String on purpose: if it were typed as UUID, a malformed
     * value would fail before reaching our code and end in a generic 500.
     */
    @GetMapping("/r/{token}")
    public ResponseEntity<Void> redirect(@PathVariable String token) {
        String destination = dispatchService.registerAccessAndGetDestination(token);
        return ResponseEntity.status(HttpStatus.FOUND)
                .header(HttpHeaders.LOCATION, destination)
                .build();
    }
}
