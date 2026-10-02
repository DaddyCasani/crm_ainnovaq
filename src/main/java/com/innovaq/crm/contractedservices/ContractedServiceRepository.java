package com.innovaq.crm.contractedservices;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ContractedServiceRepository extends JpaRepository<ContractedService, Long> {

    /** Used to build the next code: counts how many services were created this year. */
    long countByCodeStartingWith(String codePrefix);

    List<ContractedService> findByStatus(ServiceStatus status);

    List<ContractedService> findByCustomerId(Long customerId);

    List<ContractedService> findByStatusAndCustomerId(ServiceStatus status, Long customerId);
}
