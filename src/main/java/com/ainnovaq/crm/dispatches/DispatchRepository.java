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

    Page<Dispatch> findByServiceIdIn(Collection<Long> serviceIds, Pageable pageable);

    @Query("select d from Dispatch d "
            + "where d.responseDeadlineDate is not null and d.responseDeadlineDate <= :horizon "
            + "and d.responseReceivedAt is null "
            + "order by d.responseDeadlineDate asc, d.id asc")
    List<Dispatch> findWithResponseDeadlineOnOrBefore(@Param("horizon") LocalDate horizon);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Dispatch d set d.responseReceivedAt = :now "
            + "where d.id = :id and d.responseReceivedAt is null")
    int markResponseReceived(@Param("id") Long id, @Param("now") Instant now);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("update Dispatch d set d.firstAccessedAt = :now "
            + "where d.trackingToken = :token and d.firstAccessedAt is null")
    int markFirstAccess(@Param("token") UUID token, @Param("now") Instant now);
}
