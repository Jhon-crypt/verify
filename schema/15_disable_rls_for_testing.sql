-- TEMPORARY: Disable RLS for testing (NOT for production!)
-- Run this in Supabase SQL Editor to temporarily disable RLS and test uploads

-- Check current RLS status
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename IN ('customers', 'customer_documents');

-- Temporarily disable RLS on customers table
ALTER TABLE customers DISABLE ROW LEVEL SECURITY;

-- Temporarily disable RLS on customer_documents table  
ALTER TABLE customer_documents DISABLE ROW LEVEL SECURITY;

-- Check status after disabling
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename IN ('customers', 'customer_documents');

-- To re-enable RLS later (run this after testing):
-- ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
-- ALTER TABLE customer_documents ENABLE ROW LEVEL SECURITY; 