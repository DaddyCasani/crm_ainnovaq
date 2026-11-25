package com.ainnovaq.crm.dispatches;

/** One deliverable included in a dispatch (stored inside the sent_documents JSONB column). */
public record SentDocument(Long deliverableId, String fileName) {
}
