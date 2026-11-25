package com.ainnovaq.crm.contractedservices.dto;

/**
 * The minimum other modules need to point at a service: which one (code) and whose it is
 * (customerId). Deliberately smaller than ContractedServiceResponse: building that one costs an
 * extra lookup (the user who took the service) that these callers never use.
 */
public record ServiceReference(Long id, Long customerId, String code) {
}
