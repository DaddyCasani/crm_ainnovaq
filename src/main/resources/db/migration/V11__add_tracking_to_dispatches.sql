ALTER TABLE dispatches
    ADD COLUMN tracking_token UUID;

UPDATE dispatches
SET tracking_token = gen_random_uuid();

ALTER TABLE dispatches
    ALTER COLUMN tracking_token SET NOT NULL,
    ADD CONSTRAINT uq_dispatches_tracking_token UNIQUE (tracking_token);

ALTER TABLE dispatches
    ADD COLUMN first_accessed_at TIMESTAMPTZ;

COMMENT ON COLUMN dispatches.tracking_token IS 'Unguessable UUID used in the public link /r/{token} sent in the email';
COMMENT ON COLUMN dispatches.first_accessed_at IS 'Moment the client first opened the tracking link; NULL = not opened yet';
