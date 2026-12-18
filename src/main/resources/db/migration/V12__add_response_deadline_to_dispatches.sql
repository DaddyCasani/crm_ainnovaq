ALTER TABLE dispatches
    ADD COLUMN response_deadline_date DATE;

COMMENT ON COLUMN dispatches.response_deadline_date IS 'Business-day deadline for the external entity to respond; NULL = not applicable';
