-- Generic audit trail: one row per field changed on any entity. No FK to a
-- specific table (entity_name/entity_id are intentionally generic so any
-- future module can reuse this table without audit depending back on them).

CREATE TABLE audit_log (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    entity_name  VARCHAR(100) NOT NULL,
    entity_id    BIGINT       NOT NULL,
    field_name   VARCHAR(100) NOT NULL,

    -- Nullable on purpose: a field can go from having a value to empty
    -- (new_value = NULL) or the other way around, and both are auditable.
    old_value    TEXT,
    new_value    TEXT,

    changed_by   VARCHAR(150) NOT NULL,
    changed_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Supports "full history of this entity" lookups, e.g. WHERE entity_name =
-- 'Customer' AND entity_id = 5, ordered by changed_at.
CREATE INDEX idx_audit_log_entity ON audit_log (entity_name, entity_id);

COMMENT ON TABLE audit_log IS 'Generic field-level change history across entities (INNOVAQ CRM)';
