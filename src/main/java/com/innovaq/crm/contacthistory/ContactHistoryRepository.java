package com.innovaq.crm.contacthistory;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ContactHistoryRepository extends JpaRepository<ContactHistory, Long> {

    List<ContactHistory> findByCustomerIdOrderByContactDateDesc(Long customerId);
}
