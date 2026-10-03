package com.innovaq.crm.dispatches;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DispatchRepository extends JpaRepository<Dispatch, Long> {

    List<Dispatch> findByServiceIdOrderByDispatchedAtDesc(Long serviceId);
}
