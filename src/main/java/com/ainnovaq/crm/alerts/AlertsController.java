package com.ainnovaq.crm.alerts;

import com.ainnovaq.crm.contractedservices.dto.ContractedServiceResponse;
import com.ainnovaq.crm.customers.dto.CustomerResponse;
import com.ainnovaq.crm.dispatches.dto.DispatchResponse;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@Tag(name = "Alerts")
public class AlertsController {

    private final AlertsService alertsService;

    public AlertsController(AlertsService alertsService) {
        this.alertsService = alertsService;
    }

    @GetMapping("/services/at-risk")
    public List<ContractedServiceResponse> findServicesAtRisk() {
        return alertsService.findServicesAtRisk();
    }

    /** Dispatches whose external entity (SUNARP, municipality...) response deadline is overdue or due soon. */
    @GetMapping("/dispatches/at-risk")
    public List<DispatchResponse> findDispatchesAtRisk() {
        return alertsService.findDispatchesAtRisk();
    }

    @GetMapping("/customers/at-risk")
    public List<CustomerResponse> findCustomersAtRisk() {
        return alertsService.findCustomersAtRisk();
    }
}
