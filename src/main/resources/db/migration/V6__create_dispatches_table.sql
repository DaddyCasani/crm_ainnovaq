-- Dispatches module: record of each email dispatch of deliverables for a
-- contracted service. Closes the CRM cycle (contract -> deliverables -> dispatch).

CREATE TABLE dispatches (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    service_id        BIGINT       NOT NULL
                      CONSTRAINT fk_dispatches_service
                      REFERENCES contracted_services (id) ON DELETE RESTRICT,

    recipient_email   VARCHAR(150) NOT NULL,
    subject           VARCHAR(255) NOT NULL,
    drive_folder_url  VARCHAR(500),

    sent_documents    JSONB        NOT NULL DEFAULT '[]'::jsonb,

    dispatch_status   VARCHAR(10)  NOT NULL
                      CONSTRAINT chk_dispatches_status
                      CHECK (dispatch_status IN ('SENT', 'FAILED')),

    dispatched_by     VARCHAR(150),
    dispatched_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_dispatches_service_id ON dispatches (service_id);

COMMENT ON TABLE dispatches IS 'Record of deliverable email dispatches for a contracted service (INNOVAQ CRM)';
