package com.ainnovaq.crm.audit;

import com.ainnovaq.crm.audit.dto.AuditLogResponse;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class AuditService {

    public static final String CUSTOMER_ENTITY = "Customer";

    private final AuditRepository auditRepository;

    public AuditService(AuditRepository auditRepository) {
        this.auditRepository = auditRepository;
    }

    @Transactional
    public void record(String entityName, Long entityId, String fieldName,
                       Object oldValue, Object newValue) {
        AuditLog entry = new AuditLog(
                entityName,
                entityId,
                fieldName,
                stringify(oldValue),
                stringify(newValue),
                currentUserEmail()
        );
        auditRepository.save(entry);
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> findByEntity(String entityName, Long entityId) {
        return auditRepository.findByEntityNameAndEntityIdOrderByChangedAtDesc(entityName, entityId)
                .stream()
                .map(AuditLogResponse::from)
                .toList();
    }

    private static String stringify(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    private static String currentUserEmail() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new IllegalStateException("Cannot record audit without an authenticated user");
        }
        return authentication.getName();
    }
}
