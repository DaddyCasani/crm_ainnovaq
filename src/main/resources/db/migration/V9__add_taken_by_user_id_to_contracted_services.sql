ALTER TABLE contracted_services
    ADD COLUMN taken_by_user_id BIGINT NULL
        CONSTRAINT fk_contracted_services_taken_by_user
        REFERENCES users (id) ON DELETE RESTRICT;

COMMENT ON COLUMN contracted_services.taken_by_user_id IS 'User who took this service; NULL while nobody has taken it';
