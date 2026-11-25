package com.ainnovaq.crm.dispatches;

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
import java.util.Optional;
import java.util.UUID;

public interface DispatchRepository extends JpaRepository<Dispatch, Long> {

    List<Dispatch> findByServiceIdOrderByDispatchedAtDesc(Long serviceId);

    Optional<Dispatch> findByTrackingToken(UUID trackingToken);

    /** Backs GET /dispatches?customerId=: every dispatch of any of the given services, paginated. */
    Page<Dispatch> findByServiceIdIn(Collection<Long> serviceIds, Pageable pageable);

    /**
     * Dispatches STILL WAITING for the external entity whose response deadline is overdue or
     * falls on/before the horizon, most urgent first. "is not null" is explicit on purpose:
     * dispatches without an external deadline must NEVER show up here (in SQL a NULL comparison
     * is never true either, but relying on that silently would hide the rule). Dispatches whose
     * response was already registered are excluded: nothing is at risk anymore.
     */
    @Query("select d from Dispatch d "
            + "where d.responseDeadlineDate is not null and d.responseDeadlineDate <= :horizon "
            + "and d.responseReceivedAt is null "
            + "order by d.responseDeadlineDate asc, d.id asc")
    List<Dispatch> findWithResponseDeadlineOnOrBefore(@Param("horizon") LocalDate horizon);

    /**
     * Registers the external response atomically: the "response_received_at is null"
     * condition is checked by the database inside the UPDATE, so when two people click at the
     * same time only ONE update happens (returns 1) and the original moment is never overwritten.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Dispatch d set d.responseReceivedAt = :now "
            + "where d.id = :id and d.responseReceivedAt is null")
    int markResponseReceived(@Param("id") Long id, @Param("now") Instant now);

    /**
     * Records the first access atomically: the "first_accessed_at is null" condition
     * is evaluated by the database itself inside the UPDATE, so if two requests arrive
     * at the same time only ONE of them updates a row (returns 1) and the other
     * returns 0. A read-then-write in Java could let both pass the null check.
     */
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Dispatch d set d.firstAccessedAt = :now "
            + "where d.trackingToken = :token and d.firstAccessedAt is null")
    int markFirstAccess(@Param("token") UUID token, @Param("now") Instant now);
}
