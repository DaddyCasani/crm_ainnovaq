package com.ainnovaq.crm.contractedservices;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Set;

public interface ContractedServiceRepository
        extends JpaRepository<ContractedService, Long>, JpaSpecificationExecutor<ContractedService> {

    long countByCodeStartingWith(String codePrefix);

    List<ContractedService> findByStatusInAndPromisedDateLessThanEqual(
            Collection<ServiceStatus> statuses, LocalDate promisedDate);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update ContractedService s set s.takenByUserId = :userId, s.updatedAt = :now "
            + "where s.id = :id and s.takenByUserId is null")
    int takeIfFree(@Param("id") Long id, @Param("userId") Long userId, @Param("now") Instant now);

    @Query("select s.id from ContractedService s where s.customerId = :customerId")
    List<Long> findIdsByCustomerId(@Param("customerId") Long customerId);

    @Query("select distinct s.customerId from ContractedService s where s.contractDate >= :since")
    Set<Long> findDistinctCustomerIdsContractedSince(@Param("since") Instant since);
}
