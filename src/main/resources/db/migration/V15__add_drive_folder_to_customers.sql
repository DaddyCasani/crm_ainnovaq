ALTER TABLE customers
    ADD COLUMN IF NOT EXISTS drive_folder_id   VARCHAR(100),
    ADD COLUMN IF NOT EXISTS drive_folder_url  VARCHAR(500);

COMMENT ON COLUMN customers.drive_folder_id  IS 'Google Drive folder ID of this customer/project';
COMMENT ON COLUMN customers.drive_folder_url IS 'Google Drive web link to this customer folder';
