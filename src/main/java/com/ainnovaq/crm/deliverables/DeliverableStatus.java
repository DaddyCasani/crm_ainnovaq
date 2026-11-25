package com.ainnovaq.crm.deliverables;

/**
 * Where a deliverable is in its own lifecycle (the base of the visual pipeline).
 * Independent from ContractedService.status: a service can be IN_PROGRESS while
 * some of its deliverables are already SENT.
 */
public enum DeliverableStatus {
    PENDING_GENERATION,
    IN_REVIEW,
    SENT,
    SIGNED
}
