-- Dispatches module: deadline for the EXTERNAL entity (SUNARP, municipality...) to
-- answer after a dispatch. Different from contracted_services.promised_date, which
-- is the deadline of the whole service.
--
-- NULL = this dispatch has no external response deadline (e.g. plans sent to the
-- final client). Existing dispatches stay NULL: they never had one.
ALTER TABLE dispatches
    ADD COLUMN response_deadline_date DATE;

COMMENT ON COLUMN dispatches.response_deadline_date IS 'Business-day deadline for the external entity to respond; NULL = not applicable';
