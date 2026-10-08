-- Deliverables module: each deliverable gets its own lifecycle status
-- (base of the visual pipeline). Independent from contracted_services.status.

ALTER TABLE deliverables
    ADD COLUMN status VARCHAR(20) NOT NULL DEFAULT 'PENDING_GENERATION'
        CONSTRAINT chk_deliverables_status
        CHECK (status IN ('PENDING_GENERATION', 'IN_REVIEW', 'SENT', 'SIGNED'));

-- Backfill: the DEFAULT above would leave every existing row as
-- PENDING_GENERATION, including deliverables that were ALREADY emailed in a
-- successful dispatch. Those must start as SENT. The ids of what each
-- dispatch included live inside the sent_documents JSONB array
-- ([{"deliverableId": 3, "fileName": "..."}, ...]).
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
