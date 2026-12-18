package com.ainnovaq.crm.contractedservices;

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
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "contracted_services")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class ContractedService {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id")
    @Setter(AccessLevel.NONE)
    private Long id;

    @Column(name = "customer_id", nullable = false)
    private Long customerId;

    @Column(name = "code", nullable = false, unique = true, length = 20)
    @Setter(AccessLevel.NONE)
    private String code;

    @Column(name = "service_name", nullable = false, length = 200)
    private String serviceName;

    @Column(name = "contract_date", nullable = false)
    private Instant contractDate;

    @Column(name = "promised_date", nullable = false)
    private LocalDate promisedDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 25)
    private ServiceStatus status;

    @Column(name = "taken_by_user_id")
    private Long takenByUserId;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    @Setter(AccessLevel.NONE)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    @Setter(AccessLevel.NONE)
    private Instant updatedAt;

    public ContractedService(Long customerId, String code, String serviceName, LocalDate promisedDate) {
        this.customerId = customerId;
        this.code = code;
        this.serviceName = serviceName;
        this.promisedDate = promisedDate;
        this.contractDate = Instant.now();
        this.status = ServiceStatus.IN_PROGRESS;
    }
}
