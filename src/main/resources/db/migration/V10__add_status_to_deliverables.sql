ALTER TABLE deliverables
    ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'PENDING_GENERATION'
        CONSTRAINT chk_deliverables_status
        CHECK (status IN ('PENDING_GENERATION', 'IN_REVIEW', 'SENT', 'SIGNED'));

UPDATE deliverables d
SET status = 'SENT'
WHERE EXISTS (
    SELECT 1
    FROM dispatches x,
         jsonb_array_elements(x.sent_documents) AS doc
    WHERE x.dispatch_status = 'SENT'
      AND (doc ->> 'deliverableId')::bigint = d.id
);

COMMENT ON COLUMN deliverables.status IS 'Lifecycle of the deliverable: PENDING_GENERATION -> IN_REVIEW -> SENT -> SIGNED';
