-- Email OTP Table for Verification Process
-- This table stores OTP codes sent via email during the verification process

CREATE TABLE IF NOT EXISTS email_otp (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Email and OTP details
    email VARCHAR(255) NOT NULL,
    otp_code VARCHAR(6) NOT NULL, -- 6-digit OTP code
    
    -- Verification session reference
    session_id UUID REFERENCES verification_sessions(id) ON DELETE CASCADE,
    verification_id UUID, -- Links to verification configuration
    
    -- Status and tracking
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'expired', 'failed')),
    attempts INTEGER DEFAULT 0, -- Number of verification attempts
    max_attempts INTEGER DEFAULT 3, -- Maximum allowed attempts
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (CURRENT_TIMESTAMP + INTERVAL '10 minutes'), -- OTP expires in 10 minutes
    verified_at TIMESTAMP WITH TIME ZONE,
    
    -- Metadata
    ip_address INET, -- IP address from which OTP was requested
    user_agent TEXT -- User agent string
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_email_otp_email ON email_otp(email);
CREATE INDEX IF NOT EXISTS idx_email_otp_session_id ON email_otp(session_id);
CREATE INDEX IF NOT EXISTS idx_email_otp_status ON email_otp(status);
CREATE INDEX IF NOT EXISTS idx_email_otp_created_at ON email_otp(created_at);
CREATE INDEX IF NOT EXISTS idx_email_otp_expires_at ON email_otp(expires_at);

-- Create a partial unique index to ensure only one pending OTP per email/session
-- This replaces the WHERE clause in the UNIQUE constraint for better compatibility
CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_pending_otp 
ON email_otp(email, session_id) 
WHERE status = 'pending';

-- Add RLS (Row Level Security) policies
ALTER TABLE email_otp ENABLE ROW LEVEL SECURITY;

-- Policy to allow users to insert their own OTP requests
CREATE POLICY "Users can insert their own OTP requests" ON email_otp
    FOR INSERT WITH CHECK (true); -- Allow all inserts (will be handled by application logic)

-- Policy to allow users to read their own OTP codes
CREATE POLICY "Users can read their own OTP codes" ON email_otp
    FOR SELECT USING (true); -- Allow all reads (will be handled by application logic)

-- Policy to allow users to update their own OTP verification status
CREATE POLICY "Users can update their own OTP verification status" ON email_otp
    FOR UPDATE USING (true); -- Allow all updates (will be handled by application logic)

-- Function to automatically clean up expired OTP codes
CREATE OR REPLACE FUNCTION cleanup_expired_otp_codes()
RETURNS void AS $$
BEGIN
    UPDATE email_otp 
    SET status = 'expired' 
    WHERE status = 'pending' 
    AND expires_at < CURRENT_TIMESTAMP;
END;
$$ LANGUAGE plpgsql;

-- Create a trigger to automatically update expired OTP codes
CREATE OR REPLACE FUNCTION update_expired_otp_status()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.status = 'pending' AND NEW.expires_at < CURRENT_TIMESTAMP THEN
        NEW.status = 'expired';
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_expired_otp
    BEFORE UPDATE ON email_otp
    FOR EACH ROW
    EXECUTE FUNCTION update_expired_otp_status();

-- Add comments for documentation
COMMENT ON TABLE email_otp IS 'Stores email OTP codes for verification process';
COMMENT ON COLUMN email_otp.id IS 'Unique identifier for the OTP record';
COMMENT ON COLUMN email_otp.email IS 'Email address to which OTP was sent';
COMMENT ON COLUMN email_otp.otp_code IS '6-digit OTP code sent to user';
COMMENT ON COLUMN email_otp.session_id IS 'Reference to verification session';
COMMENT ON COLUMN email_otp.verification_id IS 'Reference to verification configuration';
COMMENT ON COLUMN email_otp.status IS 'Current status of the OTP (pending, verified, expired, failed)';
COMMENT ON COLUMN email_otp.attempts IS 'Number of verification attempts made';
COMMENT ON COLUMN email_otp.max_attempts IS 'Maximum allowed verification attempts';
COMMENT ON COLUMN email_otp.created_at IS 'Timestamp when OTP was created';
COMMENT ON COLUMN email_otp.expires_at IS 'Timestamp when OTP expires (default 10 minutes)';
COMMENT ON COLUMN email_otp.verified_at IS 'Timestamp when OTP was successfully verified';
COMMENT ON COLUMN email_otp.ip_address IS 'IP address from which OTP was requested';
COMMENT ON COLUMN email_otp.user_agent IS 'User agent string of the requester'; 