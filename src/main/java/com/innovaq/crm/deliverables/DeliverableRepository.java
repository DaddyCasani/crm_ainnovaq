package com.innovaq.crm.deliverables;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DeliverableRepository extends JpaRepository<Deliverable, Long> {

    List<Deliverable> findByServiceId(Long serviceId);
}
