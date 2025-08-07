-- AutoVerify Database Schema: Sessions
-- This file contains verification session related tables

-- Drop existing tables in reverse dependency order
DROP TABLE IF EXISTS session_analytics CASCADE;
DROP TABLE IF EXISTS session_webhooks CASCADE;
DROP TABLE IF EXISTS session_files CASCADE;
DROP TABLE IF EXISTS session_steps CASCADE;
DROP TABLE IF EXISTS verification_sessions CASCADE;

-- Verification sessions - main table for verification processes
CREATE TABLE verification_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    external_reference VARCHAR(255), -- Client's session reference
    configuration_id UUID, -- Will reference configurations table
    
    -- Session details
    status VARCHAR(50) DEFAULT 'initiated' CHECK (status IN ('initiated', 'in_progress', 'passed', 'failed', 'expired', 'cancelled')),
    verification_method VARCHAR(100), -- 'face_only', 'face_id', 'document_only', etc.
    required_checks TEXT[], -- Array of required verification checks
    completed_checks TEXT[], -- Array of completed verification checks
    
    -- Scores and results
    overall_score DECIMAL(5,4),
    confidence_score DECIMAL(5,4),
    risk_score DECIMAL(5,4),
    
    -- Document information
    document_type VARCHAR(100), -- 'passport', 'driving_license', 'national_id', etc.
    document_country VARCHAR(100),
    document_number VARCHAR(255),
    
    -- Liveness and face verification
    liveness_check_status VARCHAR(50) CHECK (liveness_check_status IN ('not_required', 'pending', 'passed', 'failed')),
    face_match_score DECIMAL(5,4),
    
    -- Session metadata
    device_info JSONB,
    ip_address INET,
    user_agent TEXT,
    geolocation JSONB, -- Latitude, longitude, etc.
    
    -- Timing
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    
    -- Results and errors
    failure_reasons TEXT[],
    warnings TEXT[],
    result_data JSONB, -- Detailed verification results
    webhook_sent_at TIMESTAMPTZ,
    webhook_response JSONB,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Session steps - detailed tracking of each verification step
CREATE TABLE session_steps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES verification_sessions(id) ON DELETE CASCADE,
    step_type VARCHAR(100) NOT NULL, -- 'document_capture', 'face_capture', 'liveness_check', etc.
    step_name VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL CHECK (status IN ('pending', 'in_progress', 'completed', 'failed', 'skipped')),
    score DECIMAL(5,4),
    
    -- Step data
    input_data JSONB, -- Data provided for this step
    output_data JSONB, -- Results from this step
    processing_time_ms INTEGER,
    retry_count INTEGER DEFAULT 0,
    
    -- Timing
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    
    -- Error handling
    error_code VARCHAR(100),
    error_message TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Session files - uploaded files during verification
CREATE TABLE session_files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES verification_sessions(id) ON DELETE CASCADE,
    file_type VARCHAR(100) NOT NULL, -- 'document_front', 'document_back', 'selfie', 'liveness_video', etc.
    file_name VARCHAR(255),
    file_size INTEGER,
    mime_type VARCHAR(100),
    file_path VARCHAR(500), -- Storage path or URL
    file_hash VARCHAR(255), -- For integrity checking
    
    -- Processing status
    upload_status VARCHAR(50) DEFAULT 'pending' CHECK (upload_status IN ('pending', 'uploaded', 'processing', 'processed', 'failed')),
    processing_status VARCHAR(50) DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
    
    -- Extracted data
    extracted_data JSONB, -- OCR results, face detection, etc.
    quality_score DECIMAL(5,4),
    quality_checks JSONB, -- Blur, lighting, angle, etc.
    
    -- Security
    encrypted BOOLEAN DEFAULT FALSE,
    retention_expires_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Session webhooks - webhook delivery tracking
CREATE TABLE session_webhooks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES verification_sessions(id) ON DELETE CASCADE,
    webhook_url VARCHAR(500) NOT NULL,
    event_type VARCHAR(100) NOT NULL, -- 'session_completed', 'session_failed', etc.
    payload JSONB NOT NULL,
    
    -- Delivery tracking
    delivery_status VARCHAR(50) DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'delivered', 'failed', 'retrying')),
    http_status_code INTEGER,
    response_body TEXT,
    response_headers JSONB,
    
    -- Retry logic
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    next_retry_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    delivered_at TIMESTAMPTZ
);

-- Session analytics - for reporting and analytics
CREATE TABLE session_analytics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES verification_sessions(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Date dimensions for reporting
    date_created DATE NOT NULL,
    hour_created INTEGER NOT NULL, -- 0-23
    day_of_week INTEGER NOT NULL, -- 1-7 (Monday-Sunday)
    month_created INTEGER NOT NULL, -- 1-12
    year_created INTEGER NOT NULL,
    
    -- Session attributes for filtering
    verification_method VARCHAR(100),
    document_type VARCHAR(100),
    document_country VARCHAR(100),
    final_status VARCHAR(50),
    
    -- Timing metrics
    total_duration_seconds INTEGER,
    processing_duration_seconds INTEGER,
    
    -- Quality metrics
    overall_score DECIMAL(5,4),
    document_quality_score DECIMAL(5,4),
    face_quality_score DECIMAL(5,4),
    
    -- Flags for analytics
    had_retries BOOLEAN DEFAULT FALSE,
    required_manual_review BOOLEAN DEFAULT FALSE,
    used_fallback_method BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_verification_sessions_organization_id ON verification_sessions(organization_id);
CREATE INDEX idx_verification_sessions_customer_id ON verification_sessions(customer_id);
CREATE INDEX idx_verification_sessions_status ON verification_sessions(status);
CREATE INDEX idx_verification_sessions_started_at ON verification_sessions(started_at);
CREATE INDEX idx_verification_sessions_expires_at ON verification_sessions(expires_at);
CREATE INDEX idx_verification_sessions_session_token ON verification_sessions(session_token);

CREATE INDEX idx_session_steps_session_id ON session_steps(session_id);
CREATE INDEX idx_session_steps_step_type ON session_steps(step_type);
CREATE INDEX idx_session_steps_status ON session_steps(status);

CREATE INDEX idx_session_files_session_id ON session_files(session_id);
CREATE INDEX idx_session_files_file_type ON session_files(file_type);
CREATE INDEX idx_session_files_upload_status ON session_files(upload_status);

CREATE INDEX idx_session_webhooks_session_id ON session_webhooks(session_id);
CREATE INDEX idx_session_webhooks_delivery_status ON session_webhooks(delivery_status);
CREATE INDEX idx_session_webhooks_next_retry_at ON session_webhooks(next_retry_at);

CREATE INDEX idx_session_analytics_organization_id ON session_analytics(organization_id);
CREATE INDEX idx_session_analytics_date_created ON session_analytics(date_created);
CREATE INDEX idx_session_analytics_verification_method ON session_analytics(verification_method);
CREATE INDEX idx_session_analytics_final_status ON session_analytics(final_status);

-- Apply update triggers
CREATE TRIGGER update_verification_sessions_updated_at BEFORE UPDATE ON verification_sessions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_session_files_updated_at BEFORE UPDATE ON session_files
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column(); 