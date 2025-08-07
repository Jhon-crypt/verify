-- Add verification_result column to customers table
ALTER TABLE customers ADD COLUMN IF NOT EXISTS verification_result JSONB DEFAULT NULL;
 
-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_customers_verification_result ON customers USING GIN (verification_result); 