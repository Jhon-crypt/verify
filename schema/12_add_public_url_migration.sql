-- Migration: Add public_url column to verification_configurations table
-- This adds support for public verification page URLs

-- Add the public_url column
ALTER TABLE verification_configurations 
ADD COLUMN public_url VARCHAR(500) UNIQUE;

-- Add index for performance
CREATE INDEX idx_verification_configurations_public_url ON verification_configurations(public_url);

-- Add comment for documentation
COMMENT ON COLUMN verification_configurations.public_url IS 'Public verification page URL for end-user access';

-- Optional: Update existing configurations with placeholder URLs (if needed)
-- UPDATE verification_configurations 
-- SET public_url = CONCAT('${NEXT_PUBLIC_APP_URL}/verify/', SUBSTRING(MD5(RANDOM()::text), 1, 8))
-- WHERE public_url IS NULL AND status = 'published'; 