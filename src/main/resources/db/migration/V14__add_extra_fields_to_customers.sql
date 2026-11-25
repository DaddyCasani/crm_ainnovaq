ALTER TABLE customers
    ADD COLUMN IF NOT EXISTS whatsapp        VARCHAR(20),
    ADD COLUMN IF NOT EXISTS project_type    VARCHAR(50),
    ADD COLUMN IF NOT EXISTS referred_by     VARCHAR(200),
    ADD COLUMN IF NOT EXISTS notes           TEXT,
    ADD COLUMN IF NOT EXISTS photo_url       VARCHAR(500);

COMMENT ON COLUMN customers.whatsapp     IS 'WhatsApp number for direct client communication';
COMMENT ON COLUMN customers.project_type IS 'Main project type: SANEAMIENTO, CONSTRUCCION, DISENO_INTERIOR, LICENCIA, OTRO';
COMMENT ON COLUMN customers.referred_by  IS 'How the client was referred (free text: Google, word of mouth, SUNARP, etc.)';
COMMENT ON COLUMN customers.notes        IS 'Internal quick notes about the client';
COMMENT ON COLUMN customers.photo_url    IS 'URL of client or company photo stored in S3';
