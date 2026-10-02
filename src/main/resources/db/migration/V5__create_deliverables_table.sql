-- Deliverables module: final files (links, not uploads) tied to a
-- contracted service. Google Drive links for now; no file storage.

CREATE TABLE deliverables (
    id           BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    service_id   BIGINT       NOT NULL
                 CONSTRAINT fk_deliverables_service
                 REFERENCES contracted_services (id) ON DELETE CASCADE,

    type         VARCHAR(25)  NOT NULL
                 CONSTRAINT chk_deliverables_type
                 CHECK (type IN ('CAD_PLAN', 'VR_MODEL_360', 'SUNARP_FILE', 'MUNICIPAL_LICENSE', 'OTHER')),

    file_name    VARCHAR(255) NOT NULL,
    file_url     VARCHAR(500) NOT NULL,

    uploaded_at  TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_deliverables_service_id ON deliverables (service_id);

COMMENT ON TABLE deliverables IS 'Final deliverable files (links) for a contracted service (INNOVAQ CRM)';
