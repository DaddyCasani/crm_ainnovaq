CREATE TABLE contact_history (
    id            BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    customer_id   BIGINT       NOT NULL
                  REFERENCES customers (id),
    channel       VARCHAR(20)  NOT NULL
                  CHECK (channel IN ('IN_PERSON', 'PHONE_CALL', 'WHATSAPP', 'WEB')),
    summary       VARCHAR(300) NOT NULL,
    detail        TEXT,
    contact_date  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_contact_history_customer_id ON contact_history (customer_id);

COMMENT ON TABLE contact_history IS 'Log of commercial contact interactions with a customer (INNOVAQ CRM)';
