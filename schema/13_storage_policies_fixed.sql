-- AutoVerify Storage Policies (Fixed Version)
-- Run this in Supabase SQL Editor as the postgres role

-- First, ensure the bucket exists
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'verification-documents',
  'verification-documents',
  true,
  20971520, -- 20MB limit
  ARRAY['image/jpeg', 'image/png', 'image/webp']::text[]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Create storage policies using the storage schema
-- These should be run as the supabase_admin or postgres role

-- Policy 1: Allow service role full access (for API uploads)
CREATE POLICY "service_role_all_verification_documents" ON storage.objects
AS PERMISSIVE FOR ALL
TO service_role
USING (bucket_id = 'verification-documents')
WITH CHECK (bucket_id = 'verification-documents');

-- Policy 2: Allow public read access (for displaying images)
CREATE POLICY "public_read_verification_documents" ON storage.objects
AS PERMISSIVE FOR SELECT
TO public
USING (bucket_id = 'verification-documents');

-- Policy 3: Allow authenticated users to insert (for client-side uploads)
CREATE POLICY "authenticated_insert_verification_documents" ON storage.objects
AS PERMISSIVE FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'verification-documents');

-- Policy 4: Allow authenticated users to delete (for removing files)
CREATE POLICY "authenticated_delete_verification_documents" ON storage.objects
AS PERMISSIVE FOR DELETE
TO authenticated
USING (bucket_id = 'verification-documents');

-- Policy 5: Allow service role to update (for metadata updates)
CREATE POLICY "service_role_update_verification_documents" ON storage.objects
AS PERMISSIVE FOR UPDATE
TO service_role
USING (bucket_id = 'verification-documents')
WITH CHECK (bucket_id = 'verification-documents'); 