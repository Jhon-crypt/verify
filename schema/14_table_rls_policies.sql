-- AutoVerify Table RLS Policies
-- This file creates RLS policies for database tables to allow service_role operations

-- Check if RLS is enabled and disable it temporarily for testing, or create proper policies

-- For customers table
-- Allow service_role full access to customers table
CREATE POLICY "service_role_all_customers" ON customers
FOR ALL USING (true)
WITH CHECK (true);

-- Allow service_role full access to customer_documents table  
CREATE POLICY "service_role_all_customer_documents" ON customer_documents
FOR ALL USING (true)
WITH CHECK (true);

-- Alternative: If you want organization-based access, uncomment these instead:
-- CREATE POLICY "service_role_customers_by_org" ON customers
-- FOR ALL USING (auth.role() = 'service_role')
-- WITH CHECK (auth.role() = 'service_role');

-- CREATE POLICY "service_role_documents_by_org" ON customer_documents  
-- FOR ALL USING (auth.role() = 'service_role')
-- WITH CHECK (auth.role() = 'service_role');

-- If you need to disable RLS temporarily for testing (NOT recommended for production):
-- ALTER TABLE customers DISABLE ROW LEVEL SECURITY;
-- ALTER TABLE customer_documents DISABLE ROW LEVEL SECURITY; 