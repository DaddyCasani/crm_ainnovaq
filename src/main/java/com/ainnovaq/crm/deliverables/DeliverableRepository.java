package com.ainnovaq.crm.deliverables;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DeliverableRepository extends JpaRepository<Deliverable, Long> {

    List<Deliverable> findByServiceId(Long serviceId);

    /** Backs GET /deliverables?status= (the pipeline columns). */
    Page<Deliverable> findByStatus(DeliverableStatus status, Pageable pageable);
}
