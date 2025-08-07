-- AutoVerify Database Schema: Cross-table Foreign Key Constraints
-- This file adds foreign key constraints between tables that span multiple schema files
-- Run this after all other schema files have been executed

-- Drop existing foreign key constraints if they exist
ALTER TABLE api_usage DROP CONSTRAINT IF EXISTS fk_api_usage_api_key_id;
ALTER TABLE wallet_transactions DROP CONSTRAINT IF EXISTS fk_wallet_transactions_payment_method_id;
ALTER TABLE wallet_transactions DROP CONSTRAINT IF EXISTS fk_wallet_transactions_invoice_id;

-- Add foreign key constraint between api_usage and api_keys
ALTER TABLE api_usage 
ADD CONSTRAINT fk_api_usage_api_key_id 
FOREIGN KEY (api_key_id) REFERENCES api_keys(id) ON DELETE SET NULL;

-- Add foreign key constraints for billing tables
ALTER TABLE wallet_transactions 
ADD CONSTRAINT fk_wallet_transactions_payment_method_id 
FOREIGN KEY (payment_method_id) REFERENCES payment_methods(id);

ALTER TABLE wallet_transactions 
ADD CONSTRAINT fk_wallet_transactions_invoice_id 
FOREIGN KEY (invoice_id) REFERENCES invoices(id); 