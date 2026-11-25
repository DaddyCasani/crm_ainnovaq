package com.ainnovaq.crm.contacthistory;

import com.ainnovaq.crm.contacthistory.dto.ContactHistoryResponse;
import com.ainnovaq.crm.contacthistory.dto.CreateContactHistoryRequest;
import com.ainnovaq.crm.customers.CustomerService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Set;

@Service
public class ContactHistoryService {

    private final ContactHistoryRepository contactHistoryRepository;
    private final CustomerService customerService;

    public ContactHistoryService(ContactHistoryRepository contactHistoryRepository,
                                  CustomerService customerService) {
        this.contactHistoryRepository = contactHistoryRepository;
        this.customerService = customerService;
    }

    @Transactional
    public ContactHistoryResponse create(Long customerId, CreateContactHistoryRequest request) {
        // Reutilizamos CustomerService.findById: si el cliente no existe, ya
        // lanza el 404 con el mismo mensaje/patrón que usa el resto de la API.
        // No duplicamos esa lógica aquí ni tocamos CustomerRepository directo.
        customerService.findById(customerId);

        ContactHistory contactHistory = new ContactHistory(customerId, request.channel(), request.summary());
        contactHistory.setDetail(request.detail());
        contactHistory.setContactDate(request.contactDate() != null ? request.contactDate() : Instant.now());

        ContactHistory saved = contactHistoryRepository.save(contactHistory);
        return ContactHistoryResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<ContactHistoryResponse> findByCustomerId(Long customerId) {
        // Mismo chequeo de existencia que en create(): un cliente inexistente
        // da 404, no una lista vacía ambigua.
        customerService.findById(customerId);

        return contactHistoryRepository.findByCustomerIdOrderByContactDateDesc(customerId)
                .stream()
                .map(ContactHistoryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public Set<Long> findCustomerIdsContactedSince(Instant since) {
        return contactHistoryRepository.findDistinctCustomerIdsContactedSince(since);
    }

    @Transactional
    public ContactHistoryResponse update(Long customerId, Long id, CreateContactHistoryRequest request) {
        customerService.findById(customerId);
        ContactHistory contactHistory = contactHistoryRepository.findById(id)
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Contact history not found"));
        
        if (!contactHistory.getCustomerId().equals(customerId)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Contact history does not belong to this customer");
        }

        contactHistory.setChannel(request.channel());
        contactHistory.setSummary(request.summary());
        contactHistory.setDetail(request.detail());
        if (request.contactDate() != null) {
            contactHistory.setContactDate(request.contactDate());
        }

        ContactHistory saved = contactHistoryRepository.save(contactHistory);
        return ContactHistoryResponse.from(saved);
    }

    @Transactional
    public void delete(Long customerId, Long id) {
        customerService.findById(customerId);
        ContactHistory contactHistory = contactHistoryRepository.findById(id)
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(
                        org.springframework.http.HttpStatus.NOT_FOUND, "Contact history not found"));
        
        if (!contactHistory.getCustomerId().equals(customerId)) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.BAD_REQUEST, "Contact history does not belong to this customer");
        }

        contactHistoryRepository.delete(contactHistory);
    }
}
