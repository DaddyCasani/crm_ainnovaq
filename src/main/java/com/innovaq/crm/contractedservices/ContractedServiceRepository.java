package com.innovaq.crm.contractedservices;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Set;

public interface ContractedServiceRepository extends JpaRepository<ContractedService, Long> {

    /** Used to build the next code: counts how many services were created this year. */
    long countByCodeStartingWith(String codePrefix);

    Page<ContractedService> findByStatus(ServiceStatus status, Pageable pageable);

    Page<ContractedService> findByCustomerId(Long customerId, Pageable pageable);

    Page<ContractedService> findByStatusAndCustomerId(ServiceStatus status, Long customerId, Pageable pageable);

    List<ContractedService> findByStatusInAndPromisedDateLessThanEqual(
            Collection<ServiceStatus> statuses, LocalDate promisedDate);

    @Query("select distinct s.customerId from ContractedService s where s.contractDate >= :since")
    Set<Long> findDistinctCustomerIdsContractedSince(@Param("since") Instant since);
}
