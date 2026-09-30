-- Main table of the Customers module (customer record).
--
-- Convention for "catalog" columns (document_type, origin_channel):
-- VARCHAR + CHECK instead of a native Postgres ENUM, so new values can be
-- added later with a simple ALTER TABLE.

CREATE TABLE customers (
    id                BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    document_type     VARCHAR(10)  NOT NULL
                       CHECK (document_type IN ('DNI', 'RUC', 'CE')),
    document_number   VARCHAR(20)  NOT NULL UNIQUE,

    legal_name        VARCHAR(150) NOT NULL,

    phone             VARCHAR(20),
    primary_email     VARCHAR(150),
    address           VARCHAR(300),
    district          VARCHAR(100),

    origin_channel    VARCHAR(20)  NOT NULL
                       CHECK (origin_channel IN ('IN_PERSON', 'PHONE_CALL', 'WHATSAPP', 'WEB')),

    active            BOOLEAN      NOT NULL DEFAULT TRUE,

    commercial_notes  JSONB        NOT NULL DEFAULT '[]'::jsonb,
    contact_data      JSONB        NOT NULL DEFAULT '{}'::jsonb,

    created_at        TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_customers_active ON customers (active);

COMMENT ON TABLE customers IS 'Customer records for the INNOVAQ CRM module';
