package com.ainnovaq.crm.contacthistory;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Set;

public interface ContactHistoryRepository extends JpaRepository<ContactHistory, Long> {

    List<ContactHistory> findByCustomerIdOrderByContactDateDesc(Long customerId);

    @Query("select distinct h.customerId from ContactHistory h where h.contactDate >= :since")
    Set<Long> findDistinctCustomerIdsContactedSince(@Param("since") Instant since);
}
