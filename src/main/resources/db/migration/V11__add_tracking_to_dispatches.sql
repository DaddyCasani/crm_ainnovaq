-- Dispatches module: tracking token + first-access timestamp.
-- The email will carry our own link (/r/{tracking_token}) instead of the raw
-- Drive link, so we can record the first time the client opened it.

-- 1) Add the column NULLABLE first: existing dispatches have no token yet,
--    so NOT NULL right away would fail on those rows.
ALTER TABLE dispatches
    ADD COLUMN tracking_token UUID;

-- 2) Backfill: every existing dispatch gets its own random UUID v4
--    (gen_random_uuid() is built into PostgreSQL 13+, no extension needed).
UPDATE dispatches
SET tracking_token = gen_random_uuid();

-- 3) Now that no row is NULL, enforce the rule: required and unique.
--    The UNIQUE constraint also creates the index used by GET /r/{token}.
ALTER TABLE dispatches
    ALTER COLUMN tracking_token SET NOT NULL,
    ADD CONSTRAINT uq_dispatches_tracking_token UNIQUE (tracking_token);

-- NULL = the client has not opened the link yet. Existing dispatches were sent
-- with the raw Drive link, so there is no way to know if they were opened: stay NULL.
ALTER TABLE dispatches
    ADD COLUMN first_accessed_at TIMESTAMPTZ;

COMMENT ON COLUMN dispatches.tracking_token IS 'Unguessable UUID used in the public link /r/{token} sent in the email';
COMMENT ON COLUMN dispatches.first_accessed_at IS 'Moment the client first opened the tracking link; NULL = not opened yet';
