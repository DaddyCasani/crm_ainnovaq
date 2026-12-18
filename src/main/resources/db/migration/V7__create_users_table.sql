CREATE TABLE users (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    email          VARCHAR(150) NOT NULL UNIQUE,

    password_hash  VARCHAR(255) NOT NULL,

    role           VARCHAR(10)  NOT NULL
                   CONSTRAINT chk_users_role
                   CHECK (role IN ('ADMIN', 'EMPLOYEE')),

    active         BOOLEAN      NOT NULL DEFAULT TRUE,

    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

COMMENT ON TABLE users IS 'System users for login (INNOVAQ CRM)';

INSERT INTO users (email, password_hash, role) VALUES
    ('admin@innovaq.com', '$2a$10$AOuHBvX8u1WrnLCakyYtKur7mzsjEurxYzgFRNb/sgg0E168t3bwG', 'ADMIN');
