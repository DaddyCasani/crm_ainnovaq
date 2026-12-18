ALTER TABLE dispatches
    ADD COLUMN response_received_at TIMESTAMPTZ;

COMMENT ON COLUMN dispatches.response_received_at IS 'Moment the external entity response was registered; NULL = still waiting (or not applicable)';
