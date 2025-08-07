-- AutoVerify Database Schema: Liveness Checks
-- This file contains face verification and liveness detection tables

-- Drop existing tables in reverse dependency order
DROP TABLE IF EXISTS liveness_detection_models CASCADE;
DROP TABLE IF EXISTS liveness_challenge_templates CASCADE;
DROP TABLE IF EXISTS face_matches CASCADE;
DROP TABLE IF EXISTS liveness_check_files CASCADE;
DROP TABLE IF EXISTS liveness_checks CASCADE;

-- Liveness checks - main table for face verification
CREATE TABLE liveness_checks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES verification_sessions(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    
    -- Check type and method
    check_type VARCHAR(50) NOT NULL CHECK (check_type IN ('active', 'passive', 'hybrid')),
    detection_method VARCHAR(100), -- 'blink_detection', 'head_movement', 'smile_detection', etc.
    
    -- Overall status and scores
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'passed', 'failed', 'inconclusive')),
    overall_score DECIMAL(5,4),
    confidence_score DECIMAL(5,4),
    liveness_score DECIMAL(5,4),
    quality_score DECIMAL(5,4),
    
    -- Active liveness data (user actions)
    required_actions TEXT, -- JSON array of required actions
    completed_actions TEXT, -- JSON array of completed actions
    action_sequence_correct BOOLEAN,
    
    -- Processing results
    face_detected BOOLEAN DEFAULT FALSE,
    face_count INTEGER DEFAULT 0,
    face_landmarks JSONB, -- Face landmark coordinates
    face_quality_metrics JSONB, -- Blur, lighting, angle, etc.
    
    -- Spoof detection
    spoof_detected BOOLEAN DEFAULT FALSE,
    spoof_type VARCHAR(100), -- 'photo', 'video', 'mask', '3d_model', etc.
    spoof_confidence DECIMAL(5,4),
    
    -- Processing metadata
    processing_time_ms INTEGER,
    provider VARCHAR(100), -- Face detection provider
    model_version VARCHAR(50),
    
    -- Timing
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    
    -- Failure information
    failure_reason TEXT,
    failure_code VARCHAR(100),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Liveness check files - images/videos captured during liveness
CREATE TABLE liveness_check_files (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    liveness_check_id UUID NOT NULL REFERENCES liveness_checks(id) ON DELETE CASCADE,
    
    -- File information
    file_type VARCHAR(50) NOT NULL, -- 'selfie', 'left_pose', 'right_pose', 'center_pose', 'video'
    file_name VARCHAR(255),
    file_path VARCHAR(500),
    file_size INTEGER,
    mime_type VARCHAR(100),
    file_hash VARCHAR(255),
    
    -- Capture metadata
    capture_timestamp TIMESTAMPTZ,
    device_camera VARCHAR(100), -- 'front', 'back'
    resolution VARCHAR(20), -- '1920x1080', etc.
    
    -- Processing status
    processing_status VARCHAR(50) DEFAULT 'pending' CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
    quality_score DECIMAL(5,4),
    
    -- Face analysis results
    faces_detected INTEGER DEFAULT 0,
    primary_face_bbox JSONB, -- Bounding box coordinates
    face_analysis JSONB, -- Detailed face analysis results
    
    -- Security
    encrypted BOOLEAN DEFAULT FALSE,
    retention_expires_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Face matching - comparison between document photo and liveness check
CREATE TABLE face_matches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    session_id UUID NOT NULL REFERENCES verification_sessions(id) ON DELETE CASCADE,
    document_id UUID REFERENCES customer_documents(id) ON DELETE SET NULL,
    liveness_check_id UUID REFERENCES liveness_checks(id) ON DELETE SET NULL,
    
    -- Comparison details
    match_type VARCHAR(50) NOT NULL, -- 'document_to_selfie', 'selfie_to_selfie', etc.
    reference_image_url VARCHAR(500), -- Source image for comparison
    comparison_image_url VARCHAR(500), -- Target image for comparison
    
    -- Match results
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'match', 'no_match', 'inconclusive')),
    similarity_score DECIMAL(5,4),
    confidence_score DECIMAL(5,4),
    threshold_used DECIMAL(5,4),
    
    -- Analysis details
    face_detected_ref BOOLEAN DEFAULT FALSE,
    face_detected_comp BOOLEAN DEFAULT FALSE,
    face_quality_ref DECIMAL(5,4),
    face_quality_comp DECIMAL(5,4),
    
    -- Processing metadata
    processing_time_ms INTEGER,
    provider VARCHAR(100),
    model_version VARCHAR(50),
    algorithm_used VARCHAR(100),
    
    -- Results data
    analysis_results JSONB, -- Detailed analysis results
    feature_vectors JSONB, -- Face feature vectors (if stored)
    
    -- Timing
    processed_at TIMESTAMPTZ,
    
    -- Failure information
    failure_reason TEXT,
    failure_code VARCHAR(100),
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Liveness challenge templates - predefined challenges for active liveness
CREATE TABLE liveness_challenge_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Template details
    name VARCHAR(255) NOT NULL,
    description TEXT,
    challenge_type VARCHAR(50) NOT NULL, -- 'blink', 'smile', 'head_turn', 'multi_action'
    difficulty_level VARCHAR(50) DEFAULT 'medium', -- 'easy', 'medium', 'hard'
    
    -- Challenge configuration
    actions_required TEXT, -- JSON array of required actions
    sequence_matters BOOLEAN DEFAULT FALSE,
    time_limit_seconds INTEGER DEFAULT 30,
    retry_limit INTEGER DEFAULT 3,
    
    -- Quality requirements
    min_face_size INTEGER DEFAULT 100, -- Minimum face size in pixels
    max_faces_allowed INTEGER DEFAULT 1,
    lighting_requirements JSONB,
    angle_requirements JSONB,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    usage_count INTEGER DEFAULT 0,
    success_rate DECIMAL(5,4),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Liveness detection models - AI model configurations
CREATE TABLE liveness_detection_models (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Model information
    name VARCHAR(255) NOT NULL,
    version VARCHAR(50) NOT NULL,
    provider VARCHAR(100) NOT NULL, -- 'aws_rekognition', 'azure_face', 'custom', etc.
    model_type VARCHAR(50) NOT NULL, -- 'active', 'passive', 'hybrid'
    
    -- Configuration
    model_config JSONB, -- Provider-specific configuration
    thresholds JSONB, -- Detection thresholds
    supported_actions TEXT, -- JSON array of supported actions
    
    -- Performance metrics
    accuracy_rate DECIMAL(5,4),
    false_positive_rate DECIMAL(5,4),
    false_negative_rate DECIMAL(5,4),
    avg_processing_time_ms INTEGER,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    is_default BOOLEAN DEFAULT FALSE,
    deployment_date DATE,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_liveness_checks_session_id ON liveness_checks(session_id);
CREATE INDEX idx_liveness_checks_customer_id ON liveness_checks(customer_id);
CREATE INDEX idx_liveness_checks_status ON liveness_checks(status);
CREATE INDEX idx_liveness_checks_check_type ON liveness_checks(check_type);
CREATE INDEX idx_liveness_checks_started_at ON liveness_checks(started_at);

CREATE INDEX idx_liveness_check_files_liveness_check_id ON liveness_check_files(liveness_check_id);
CREATE INDEX idx_liveness_check_files_file_type ON liveness_check_files(file_type);
CREATE INDEX idx_liveness_check_files_processing_status ON liveness_check_files(processing_status);

CREATE INDEX idx_face_matches_session_id ON face_matches(session_id);
CREATE INDEX idx_face_matches_document_id ON face_matches(document_id);
CREATE INDEX idx_face_matches_liveness_check_id ON face_matches(liveness_check_id);
CREATE INDEX idx_face_matches_status ON face_matches(status);
CREATE INDEX idx_face_matches_match_type ON face_matches(match_type);

CREATE INDEX idx_liveness_challenge_templates_organization_id ON liveness_challenge_templates(organization_id);
CREATE INDEX idx_liveness_challenge_templates_challenge_type ON liveness_challenge_templates(challenge_type);
CREATE INDEX idx_liveness_challenge_templates_is_active ON liveness_challenge_templates(is_active);

CREATE INDEX idx_liveness_detection_models_organization_id ON liveness_detection_models(organization_id);
CREATE INDEX idx_liveness_detection_models_provider ON liveness_detection_models(provider);
CREATE INDEX idx_liveness_detection_models_is_active ON liveness_detection_models(is_active);

-- Apply update triggers
CREATE TRIGGER update_liveness_checks_updated_at BEFORE UPDATE ON liveness_checks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_liveness_check_files_updated_at BEFORE UPDATE ON liveness_check_files
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_liveness_challenge_templates_updated_at BEFORE UPDATE ON liveness_challenge_templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_liveness_detection_models_updated_at BEFORE UPDATE ON liveness_detection_models
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column(); 