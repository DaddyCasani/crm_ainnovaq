-- Auth module: system users who can log in. No public self-registration --
-- rows are created manually (this seed today, an admin-only endpoint later).

CREATE TABLE users (
    id             BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    email          VARCHAR(150) NOT NULL UNIQUE,

    -- BCrypt output is always 60 chars; 255 leaves room for a future
    -- algorithm change (e.g. Argon2) without a new migration.
    password_hash  VARCHAR(255) NOT NULL,

    role           VARCHAR(10)  NOT NULL
                   CONSTRAINT chk_users_role
                   CHECK (role IN ('ADMIN', 'EMPLOYEE')),

    active         BOOLEAN      NOT NULL DEFAULT TRUE,

    created_at     TIMESTAMPTZ  NOT NULL DEFAULT now()
);

COMMENT ON TABLE users IS 'System users for login (INNOVAQ CRM)';

-- Seed: 1 test ADMIN user. Password is "Admin123!" -- only the BCrypt hash
-- is stored, generated with the same BCryptPasswordEncoder the app uses.
INSERT INTO users (email, password_hash, role) VALUES
    ('admin@innovaq.com', '$2a$10$AOuHBvX8u1WrnLCakyYtKur7mzsjEurxYzgFRNb/sgg0E168t3bwG', 'ADMIN');
