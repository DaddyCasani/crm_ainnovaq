package com.innovaq.crm.contractedservices;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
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

    /**
     * Atomic "take if free": a single UPDATE that only matches while nobody has
     * taken the service. Postgres returns how many rows changed (1 = taken now,
     * 0 = already taken or missing). Doing "read, check, save" in Java instead
     * would let two simultaneous requests both see "free" and the last silently win.
     * A bulk UPDATE skips @UpdateTimestamp, so updatedAt is set here by hand.
     * clearAutomatically drops stale cached entities so the next read hits the DB.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update ContractedService s set s.takenByUserId = :userId, s.updatedAt = :now "
            + "where s.id = :id and s.takenByUserId is null")
    int takeIfFree(@Param("id") Long id, @Param("userId") Long userId, @Param("now") Instant now);

    @Query("select s.id from ContractedService s where s.customerId = :customerId")
    List<Long> findIdsByCustomerId(@Param("customerId") Long customerId);

    @Query("select distinct s.customerId from ContractedService s where s.contractDate >= :since")
    Set<Long> findDistinctCustomerIdsContractedSince(@Param("since") Instant since);
}
