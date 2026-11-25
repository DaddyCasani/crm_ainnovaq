package com.ainnovaq.crm.customers;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

/**
 * Data access for Customer. Spring Data JPA generates the implementation
 * at startup; we only declare what we need.
 */
public interface CustomerRepository extends JpaRepository<Customer, Long> {

    boolean existsByDocumentNumber(String documentNumber);

    /** Used on update: true if ANOTHER customer (different id) already has this documentNumber. */
    boolean existsByDocumentNumberAndIdNot(String documentNumber, Long id);

    Page<Customer> findByActive(boolean active, Pageable pageable);

    List<Customer> findByActive(boolean active);
}
