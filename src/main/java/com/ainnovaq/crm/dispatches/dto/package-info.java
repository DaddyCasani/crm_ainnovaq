/**
 * Exposed as a named interface so other modules (e.g. alerts) can use the
 * DispatchResponse returned by DispatchService's public API methods, without
 * this package losing its "dto" organization.
 */
@org.springframework.modulith.NamedInterface("dto")
package com.ainnovaq.crm.dispatches.dto;
