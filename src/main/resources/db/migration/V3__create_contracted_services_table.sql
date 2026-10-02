-- Contracted Services module: one row per service contracted by a customer.

CREATE TABLE contracted_services (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    customer_id    BIGINT       NOT NULL
                   CONSTRAINT fk_contracted_services_customer
                   REFERENCES customers (id) ON DELETE RESTRICT,

    code           VARCHAR(20)  NOT NULL
                   CONSTRAINT uq_contracted_services_code UNIQUE,

    service_name   VARCHAR(200) NOT NULL,

    contract_date  TIMESTAMPTZ  NOT NULL DEFAULT now(),
    promised_date  DATE         NOT NULL,

    status         VARCHAR(25)  NOT NULL DEFAULT 'IN_PROGRESS'
                   CONSTRAINT chk_contracted_services_status
                   CHECK (status IN ('IN_PROGRESS', 'READY_FOR_DELIVERY', 'DELIVERED', 'CANCELLED')),

    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

CREATE INDEX idx_contracted_services_customer_id ON contracted_services (customer_id);
CREATE INDEX idx_contracted_services_status ON contracted_services (status);

COMMENT ON TABLE contracted_services IS 'Services contracted by customers, tracked from contract to delivery (INNOVAQ CRM)';
