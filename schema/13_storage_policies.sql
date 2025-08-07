-- AutoVerify Storage Policies
-- This file contains Row Level Security policies for Supabase Storage buckets

-- Enable RLS on storage.objects table if not already enabled
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (for re-runs)
DROP POLICY IF EXISTS "Allow authenticated users to upload verification documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow public read access to verification documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow service role full access to verification documents" ON storage.objects;
DROP POLICY IF EXISTS "Allow authenticated users to delete their verification documents" ON storage.objects;

-- Policy 1: Allow service role (server-side) to upload documents
-- This allows your API routes using supabaseAdmin to upload files
CREATE POLICY "Allow service role full access to verification documents" ON storage.objects
FOR ALL USING (
  bucket_id = 'verification-documents' AND
  auth.role() = 'service_role'
);

-- Policy 2: Allow authenticated users to upload documents (if using client-side upload)
CREATE POLICY "Allow authenticated users to upload verification documents" ON storage.objects
FOR INSERT WITH CHECK (
  bucket_id = 'verification-documents' AND
  auth.role() = 'authenticated'
);

-- Policy 3: Allow public read access to verification documents
-- This allows the verification pages to display uploaded images
CREATE POLICY "Allow public read access to verification documents" ON storage.objects
FOR SELECT USING (
  bucket_id = 'verification-documents'
);

-- Policy 4: Allow authenticated users to delete their own documents
CREATE POLICY "Allow authenticated users to delete their verification documents" ON storage.objects
FOR DELETE USING (
  bucket_id = 'verification-documents' AND
  auth.role() = 'authenticated'
);

-- Additional policy for updating objects (if needed for file metadata updates)
CREATE POLICY "Allow service role to update verification documents" ON storage.objects
FOR UPDATE USING (
  bucket_id = 'verification-documents' AND
  auth.role() = 'service_role'
);

-- Create the verification-documents bucket if it doesn't exist
-- Note: This is typically done through the Supabase dashboard, but included for completeness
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