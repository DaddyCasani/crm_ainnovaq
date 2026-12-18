CREATE TABLE audit_log (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    entity_name  VARCHAR(100) NOT NULL,
    entity_id    BIGINT       NOT NULL,
    field_name   VARCHAR(100) NOT NULL,

    old_value    TEXT,
    new_value    TEXT,

    changed_by   VARCHAR(150) NOT NULL,
    changed_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_log_entity ON audit_log (entity_name, entity_id);

COMMENT ON TABLE audit_log IS 'Generic field-level change history across entities (INNOVAQ CRM)';
