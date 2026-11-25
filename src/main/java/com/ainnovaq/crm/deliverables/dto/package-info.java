/**
 * Exposed as a named interface so other modules (e.g. dispatches) can read
 * fields from DeliverableResponse returned by DeliverableService's public
 * API methods, without this package losing its "dto" organization.
 */
@org.springframework.modulith.NamedInterface("dto")
package com.ainnovaq.crm.deliverables.dto;
