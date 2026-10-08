-- Dispatches module: moment the EXTERNAL entity (SUNARP, municipality...) answered a dispatch.
-- It is registered by hand (no API can know when an entity responds) and takes the dispatch
-- out of GET /dispatches/at-risk.
--
-- NULL = no response registered yet. Existing dispatches stay NULL.
ALTER TABLE dispatches
    ADD COLUMN response_received_at TIMESTAMPTZ;

COMMENT ON COLUMN dispatches.response_received_at IS 'Moment the external entity response was registered; NULL = still waiting (or not applicable)';
