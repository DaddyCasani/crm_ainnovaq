package com.innovaq.crm.customers;

import com.innovaq.crm.customers.dto.CreateCustomerRequest;
import com.innovaq.crm.customers.dto.CustomerResponse;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class CustomerService {

    private final CustomerRepository customerRepository;

    public CustomerService(CustomerRepository customerRepository) {
        this.customerRepository = customerRepository;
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

        Customer saved = customerRepository.save(customer);
        return CustomerResponse.from(saved);
    }

    @Transactional(readOnly = true)
    public List<CustomerResponse> findAll() {
        return customerRepository.findAll()
                .stream()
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
}
