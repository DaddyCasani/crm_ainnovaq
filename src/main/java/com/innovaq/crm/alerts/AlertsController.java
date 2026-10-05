package com.innovaq.crm.alerts;

import com.innovaq.crm.contractedservices.dto.ContractedServiceResponse;
import com.innovaq.crm.customers.dto.CustomerResponse;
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

    @GetMapping("/customers/at-risk")
    public List<CustomerResponse> findCustomersAtRisk() {
        return alertsService.findCustomersAtRisk();
    }
}
