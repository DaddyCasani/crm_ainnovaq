package com.ainnovaq.crm.contacthistory;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;

/**
 * A single logged contact interaction with a customer. Maps to the
 * "contact_history" table created in V2__create_contact_history_table.sql.
 *
 * customerId is a raw foreign key (Long), NOT a @ManyToOne relation: this
 * module stays independent of the Customer JPA entity. If we need customer
 * data, we ask CustomerService explicitly instead of letting Hibernate load
 * it automatically across the module boundary.
 */
@Entity
@Table(name = "contact_history")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ContactHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    @Setter(AccessLevel.NONE)
    private Long id;

    @Column(name = "customer_id", nullable = false)
    private Long customerId;

    @Enumerated(EnumType.STRING)
    @Column(name = "channel", nullable = false, length = 20)
    private ContactChannel channel;

    @Column(name = "summary", nullable = false, length = 300)
    private String summary;

    @Column(name = "detail", columnDefinition = "text")
    private String detail;

    /** Business date: when the contact actually happened (can be backfilled). */
    @Column(name = "contact_date", nullable = false)
    private Instant contactDate;

    /** Audit date: when this row was inserted. Hibernate-managed, never set by hand. */
    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Instant createdAt;

    public ContactHistory(Long customerId, ContactChannel channel, String summary) {
        this.customerId = customerId;
        this.channel = channel;
        this.summary = summary;
    }
}
