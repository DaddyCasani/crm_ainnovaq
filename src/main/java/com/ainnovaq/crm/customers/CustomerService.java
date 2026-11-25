package com.ainnovaq.crm.customers;

import com.ainnovaq.crm.audit.AuditService;
import com.ainnovaq.crm.audit.dto.AuditLogResponse;
import com.ainnovaq.crm.customers.dto.ChangeStatusRequest;
import com.ainnovaq.crm.customers.dto.CreateCustomerRequest;
import com.ainnovaq.crm.customers.dto.CustomerResponse;
import com.ainnovaq.crm.customers.dto.DocumentNumberFormat;
import com.ainnovaq.crm.customers.dto.UpdateCustomerRequest;
import com.ainnovaq.crm.shared.PagedResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;
    private final AuditService auditService;

    public CustomerService(CustomerRepository customerRepository, AuditService auditService) {
        this.customerRepository = customerRepository;
        this.auditService = auditService;
    }

    @Transactional
    public CustomerResponse create(CreateCustomerRequest request) {
        if (customerRepository.existsByDocumentNumber(request.documentNumber())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "A customer with documentNumber '" + request.documentNumber() + "' already exists");
        }

        Customer customer = new Customer(
                request.documentType(),
                request.documentNumber(),
                request.legalName(),
                request.originChannel()
        );
        customer.setPhone(request.phone());
        customer.setPrimaryEmail(request.primaryEmail());
        customer.setAddress(request.address());
        customer.setDistrict(request.district());
        if (request.contactData() != null) {
            customer.setContactData(request.contactData());
        }
        if (request.driveFolderId() != null) {
            customer.setDriveFolderId(request.driveFolderId());
        }
        if (request.driveFolderUrl() != null) {
            customer.setDriveFolderUrl(request.driveFolderUrl());
        }

        Customer saved = customerRepository.save(customer);
        return CustomerResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public PagedResponse<CustomerResponse> findAll(Boolean active, Pageable pageable) {
        Page<Customer> page = (active == null)
                ? customerRepository.findAll(pageable)
                : customerRepository.findByActive(active, pageable);

        return PagedResponse.from(page, CustomerResponse::from);
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> findActive() {
        return customerRepository.findByActive(true).stream()
                .map(CustomerResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public CustomerResponse findById(Long id) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No customer found with id " + id));
        return CustomerResponse.from(customer);
    }

    @Transactional
    public CustomerResponse update(Long id, UpdateCustomerRequest request) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No customer found with id " + id));

        // Capture old values BEFORE mutating. Hibernate @PostUpdate cannot do
        // this cheaply: by the time it fires, the entity already holds the
        // new values, and the callback does not receive the previous snapshot.
        if (request.documentType() != null) {
            recordIfChanged(id, "documentType", customer.getDocumentType(), request.documentType());
            customer.setDocumentType(request.documentType());
        }

        if (request.documentNumber() != null) {
            DocumentType effectiveType = customer.getDocumentType();
            if (!DocumentNumberFormat.matches(effectiveType, request.documentNumber())) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "'" + request.documentNumber() + "' is not a valid number for document type "
                                + effectiveType);
            }
            if (customerRepository.existsByDocumentNumberAndIdNot(request.documentNumber(), id)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT,
                        "A customer with documentNumber '" + request.documentNumber() + "' already exists");
            }
            recordIfChanged(id, "documentNumber", customer.getDocumentNumber(), request.documentNumber());
            customer.setDocumentNumber(request.documentNumber());
        }

        if (request.legalName() != null) {
            String trimmedLegalName = request.legalName().trim();
            if (trimmedLegalName.isEmpty()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "legalName no puede quedar vacío");
            }
            recordIfChanged(id, "legalName", customer.getLegalName(), trimmedLegalName);
            customer.setLegalName(trimmedLegalName);
        }
        if (request.phone() != null) {
            recordIfChanged(id, "phone", customer.getPhone(), request.phone());
            customer.setPhone(request.phone());
        }
        if (request.primaryEmail() != null) {
            if (request.primaryEmail().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "primaryEmail no puede ser un string vacío (usa null, o no envíes el campo, para no tocarlo)");
            }
            recordIfChanged(id, "primaryEmail", customer.getPrimaryEmail(), request.primaryEmail());
            customer.setPrimaryEmail(request.primaryEmail());
        }
        if (request.address() != null) {
            recordIfChanged(id, "address", customer.getAddress(), request.address());
            customer.setAddress(request.address());
        }
        if (request.district() != null) {
            recordIfChanged(id, "district", customer.getDistrict(), request.district());
            customer.setDistrict(request.district());
        }
        if (request.originChannel() != null) {
            recordIfChanged(id, "originChannel", customer.getOriginChannel(), request.originChannel());
            customer.setOriginChannel(request.originChannel());
        }
        if (request.contactData() != null) {
            recordIfChanged(id, "contactData", customer.getContactData(), request.contactData());
            customer.setContactData(request.contactData());
        }
        if (request.whatsapp() != null) {
            recordIfChanged(id, "whatsapp", customer.getWhatsapp(), request.whatsapp());
            customer.setWhatsapp(request.whatsapp());
        }
        if (request.projectType() != null) {
            recordIfChanged(id, "projectType", customer.getProjectType(), request.projectType());
            customer.setProjectType(request.projectType());
        }
        if (request.referredBy() != null) {
            recordIfChanged(id, "referredBy", customer.getReferredBy(), request.referredBy());
            customer.setReferredBy(request.referredBy());
        }
        if (request.notes() != null) {
            customer.setNotes(request.notes());
        }
        if (request.photoUrl() != null) {
            customer.setPhotoUrl(request.photoUrl());
        }
        if (request.driveFolderId() != null) {
            customer.setDriveFolderId(request.driveFolderId());
        }
        if (request.driveFolderUrl() != null) {
            customer.setDriveFolderUrl(request.driveFolderUrl());
        }

        Customer saved = customerRepository.saveAndFlush(customer);
        return CustomerResponse.from(saved);
    }

    @Transactional
    public CustomerResponse changeStatus(Long id, ChangeStatusRequest request) {
        Customer customer = customerRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "No customer found with id " + id));

        // Idempotente a propósito: si ya está en el estado pedido, no hay
        // nada que escribir. Devolvemos el estado actual tal cual, sin UPDATE.
        if (customer.isActive() == request.active()) {
            return CustomerResponse.from(customer);
        }

        // Same pattern as update(): record BEFORE mutating, while the entity
        // still holds the old value. AuditService stringifies booleans as
        // "true"/"false" and takes changedBy from the authenticated user.
        recordIfChanged(id, "active", customer.isActive(), request.active());
        customer.setActive(request.active());
        Customer saved = customerRepository.saveAndFlush(customer);
        return CustomerResponse.from(saved);
    }

    /**
     * Public API for other modules: id -> legal name for a whole batch in ONE query
     * (WHERE id IN (...)), so a page of 20 deliverables needs 1 lookup, not 20.
     * Unknown ids are simply absent from the map.
     */
    @Transactional(readOnly = true)
    public Map<Long, String> findLegalNamesByIds(Collection<Long> ids) {
        if (ids.isEmpty()) {
            return Map.of(); // skip the query: "IN ()" has nothing to look for
        }
        return customerRepository.findAllById(ids).stream()
                .collect(Collectors.toMap(Customer::getId, Customer::getLegalName));
    }

    @Transactional(readOnly = true)
    public List<AuditLogResponse> findAuditLog(Long id) {
        findById(id); // 404 if the customer does not exist
        return auditService.findByEntity(AuditService.CUSTOMER_ENTITY, id);
    }

    private void recordIfChanged(Long customerId, String fieldName, Object oldValue, Object newValue) {
        if (Objects.equals(oldValue, newValue)) {
            return;
        }
        auditService.record(AuditService.CUSTOMER_ENTITY, customerId, fieldName, oldValue, newValue);
    }
}
