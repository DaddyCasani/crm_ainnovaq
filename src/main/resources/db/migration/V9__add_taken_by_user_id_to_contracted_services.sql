-- Contracted Services module: which user "took" (is working on) each service.
-- Nullable on purpose: a freshly created service has not been taken by anyone,
-- and every row that existed before this migration stays NULL.
--
-- Foreign key to users with RESTRICT: users are never deleted (they are
-- deactivated instead), and the FK guarantees this column can never point at
-- a user that does not exist. No index yet: nothing filters by this column.

ALTER TABLE contracted_services
    ADD COLUMN taken_by_user_id BIGINT NULL
        CONSTRAINT fk_contracted_services_taken_by_user
        REFERENCES users (id) ON DELETE RESTRICT;

COMMENT ON COLUMN contracted_services.taken_by_user_id IS 'User who took this service; NULL while nobody has taken it';
