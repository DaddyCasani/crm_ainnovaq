package com.innovaq.crm.contractedservices;

import com.innovaq.crm.contractedservices.dto.ContractedServiceResponse;
import com.innovaq.crm.contractedservices.dto.CreateContractedServiceRequest;
import com.innovaq.crm.customers.CustomerService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Year;
import java.util.List;

@Service
public class ContractedServiceService {

    private final ContractedServiceRepository contractedServiceRepository;
    private final CustomerService customerService;

    public ContractedServiceService(ContractedServiceRepository contractedServiceRepository,
                                     CustomerService customerService) {
        this.contractedServiceRepository = contractedServiceRepository;
        this.customerService = customerService;
    }

    @Transactional
    public ContractedServiceResponse create(CreateContractedServiceRequest request) {
        customerService.findById(request.customerId()); // reuse existing 404 behavior

        String code = generateNextCode();
        ContractedService contractedService = new ContractedService(
                request.customerId(),
                code,
                request.serviceName(),
                request.promisedDate()
        );

        ContractedService saved = contractedServiceRepository.save(contractedService);
        return ContractedServiceResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<ContractedServiceResponse> findAll(ServiceStatus status, Long customerId) {
        List<ContractedService> services;
        if (status != null && customerId != null) {
            services = contractedServiceRepository.findByStatusAndCustomerId(status, customerId);
        } else if (status != null) {
            services = contractedServiceRepository.findByStatus(status);
        } else if (customerId != null) {
            services = contractedServiceRepository.findByCustomerId(customerId);
        } else {
            services = contractedServiceRepository.findAll();
        }

        return services.stream()
                .map(ContractedServiceResponse::from)
                .toList();
    }

    /** Builds e.g. "SRV-2026-001": prefix + current year + zero-padded count of services created this year. */
    private String generateNextCode() {
        String prefix = "SRV-" + Year.now() + "-";
        long countThisYear = contractedServiceRepository.countByCodeStartingWith(prefix);
        long nextNumber = countThisYear + 1;
        return prefix + String.format("%03d", nextNumber);
    }
}
