-- Add verification_level to verification_sessions table
ALTER TABLE verification_sessions
    ADD COLUMN IF NOT EXISTS verification_level VARCHAR(50) DEFAULT 'standard' CHECK (verification_level IN ('basic', 'standard', 'advanced', 'custom'));

-- Add missing columns and fix mismatches in liveness_checks table
DO $$
BEGIN
    -- Drop existing constraints if they exist
    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'liveness_checks_status_check'
        AND table_name = 'liveness_checks'
    ) THEN
        ALTER TABLE liveness_checks DROP CONSTRAINT liveness_checks_status_check;
    END IF;

    IF EXISTS (
        SELECT 1 FROM information_schema.table_constraints 
        WHERE constraint_name = 'face_matches_status_check'
        AND table_name = 'face_matches'
    ) THEN
        ALTER TABLE face_matches DROP CONSTRAINT face_matches_status_check;
    END IF;
END $$;

-- Add columns and modify constraints
ALTER TABLE liveness_checks 
    ADD COLUMN IF NOT EXISTS liveness_type VARCHAR(50) DEFAULT 'pose_verification' CHECK (liveness_type IN ('pose_verification', 'blink_detection', 'smile_detection', 'head_movement')),
    ADD COLUMN IF NOT EXISTS result JSONB DEFAULT NULL,
    ADD COLUMN IF NOT EXISTS profile_picture_url TEXT DEFAULT NULL,
    ALTER COLUMN check_type DROP NOT NULL, -- Make it optional since we have liveness_type
    ALTER COLUMN check_type SET DEFAULT 'active',
    ALTER COLUMN status SET DEFAULT 'pending';

ALTER TABLE liveness_checks 
    ADD CONSTRAINT liveness_checks_status_check 
    CHECK (status IN ('pending', 'processing', 'passed', 'failed', 'inconclusive', 'completed'));

-- Add missing columns and fix mismatches in face_matches table
ALTER TABLE face_matches
    ADD COLUMN IF NOT EXISTS result JSONB DEFAULT NULL,
    ALTER COLUMN status SET DEFAULT 'pending';

ALTER TABLE face_matches 
    ADD CONSTRAINT face_matches_status_check 
    CHECK (status IN ('pending', 'processing', 'match', 'no_match', 'inconclusive', 'completed'));

-- Create storage bucket for liveness check files if not exists
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM storage.buckets WHERE id = 'liveness-checks') THEN
        INSERT INTO storage.buckets (id, name, public) VALUES ('liveness-checks', 'liveness-checks', false);
    END IF;
END $$;

-- Drop existing policies if they exist
DO $$
BEGIN
    BEGIN
        DROP POLICY IF EXISTS "Allow authenticated users to upload liveness check files" ON storage.objects;
    EXCEPTION WHEN insufficient_privilege THEN
        -- Policy doesn't exist or we don't have permission, continue
    END;
    
    BEGIN
        DROP POLICY IF EXISTS "Allow authenticated users to read their own liveness check files" ON storage.objects;
    EXCEPTION WHEN insufficient_privilege THEN
        -- Policy doesn't exist or we don't have permission, continue
    END;
END $$;

-- Create policies only if we have the required permissions
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM information_schema.table_privileges 
        WHERE table_schema = 'storage' 
        AND table_name = 'objects' 
        AND privilege_type = 'INSERT'
    ) THEN
        EXECUTE $policy$
        CREATE POLICY "Allow authenticated users to upload liveness check files" ON storage.objects
            FOR INSERT TO authenticated
            WITH CHECK (bucket_id = 'liveness-checks')
        $policy$;

        EXECUTE $policy$
        CREATE POLICY "Allow authenticated users to read their own liveness check files" ON storage.objects
            FOR SELECT TO authenticated
            USING (bucket_id = 'liveness-checks')
        $policy$;
    END IF;
END $$;

-- Add RLS to storage bucket
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;

-- Update bucket configuration
update storage.buckets
set 
    file_size_limit = 52428800, -- 50MB limit
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'liveness-checks'; 