package com.innovaq.crm.dispatches;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DispatchRepository extends JpaRepository<Dispatch, Long> {

    List<Dispatch> findByServiceIdOrderByDispatchedAtDesc(Long serviceId);

    Optional<Dispatch> findByTrackingToken(UUID trackingToken);

    /**
     * Dispatches STILL WAITING for the external entity whose response deadline is overdue or
     * falls on/before the horizon, most urgent first. "is not null" is explicit on purpose:
     * dispatches without an external deadline must NEVER show up here (in SQL a NULL comparison
     * is never true either, but relying on that silently would hide the rule).
     */
    @Query("select d from Dispatch d "
            + "where d.responseDeadlineDate is not null and d.responseDeadlineDate <= :horizon "
            + "order by d.responseDeadlineDate asc, d.id asc")
    List<Dispatch> findWithResponseDeadlineOnOrBefore(@Param("horizon") LocalDate horizon);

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
