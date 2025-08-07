-- AutoVerify Database Schema: Configurations
-- This file contains verification workflow and configuration tables

-- Drop existing tables in reverse dependency order
DROP TABLE IF EXISTS configuration_analytics CASCADE;
DROP TABLE IF EXISTS configuration_versions CASCADE;
DROP TABLE IF EXISTS configuration_templates CASCADE;
DROP TABLE IF EXISTS configuration_rules CASCADE;
DROP TABLE IF EXISTS configuration_steps CASCADE;
DROP TABLE IF EXISTS verification_configurations CASCADE;

-- Verification configurations - workflow templates
CREATE TABLE verification_configurations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Configuration details
    name VARCHAR(255) NOT NULL,
    description TEXT,
    version VARCHAR(50) DEFAULT '1.0',
    
    -- Status
    status VARCHAR(50) DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    is_default BOOLEAN DEFAULT FALSE,
    
    -- Workflow settings
    verification_steps JSONB NOT NULL, -- Array of verification steps
    required_documents TEXT, -- JSON array of required document types
    optional_documents TEXT, -- JSON array of optional document types
    
    -- Liveness settings
    liveness_required BOOLEAN DEFAULT TRUE,
    liveness_type VARCHAR(50) DEFAULT 'active' CHECK (liveness_type IN ('active', 'passive', 'hybrid', 'none')),
    face_match_required BOOLEAN DEFAULT TRUE,
    face_match_threshold DECIMAL(3,2) DEFAULT 0.85,
    
    -- Document verification settings
    document_verification_enabled BOOLEAN DEFAULT TRUE,
    ocr_enabled BOOLEAN DEFAULT TRUE,
    manual_review_required BOOLEAN DEFAULT FALSE,
    
    -- Quality requirements
    min_document_quality DECIMAL(3,2) DEFAULT 0.7,
    min_face_quality DECIMAL(3,2) DEFAULT 0.7,
    
    -- Timeout and retry settings
    session_timeout_minutes INTEGER DEFAULT 30,
    max_retry_attempts INTEGER DEFAULT 3,
    retry_delay_seconds INTEGER DEFAULT 5,
    
    -- Notification settings
    webhook_url VARCHAR(500),
    notification_events TEXT, -- JSON array of events to notify
    
    -- Compliance and security
    data_retention_days INTEGER DEFAULT 90,
    encryption_required BOOLEAN DEFAULT TRUE,
    compliance_level VARCHAR(50) DEFAULT 'standard', -- 'basic', 'standard', 'enhanced'
    
    -- Usage tracking
    usage_count INTEGER DEFAULT 0,
    success_rate DECIMAL(5,4),
    avg_completion_time_minutes INTEGER,
    
    -- Public access
    public_url VARCHAR(500) UNIQUE, -- Public verification page URL
    
    -- Metadata
    created_by_user_id UUID REFERENCES users(id),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Configuration steps - individual verification steps
CREATE TABLE configuration_steps (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    configuration_id UUID NOT NULL REFERENCES verification_configurations(id) ON DELETE CASCADE,
    
    -- Step details
    step_name VARCHAR(255) NOT NULL,
    step_type VARCHAR(100) NOT NULL, -- 'document_capture', 'face_capture', 'liveness_check', 'verification', etc.
    step_order INTEGER NOT NULL,
    
    -- Step configuration
    is_required BOOLEAN DEFAULT TRUE,
    can_skip BOOLEAN DEFAULT FALSE,
    max_attempts INTEGER DEFAULT 3,
    timeout_seconds INTEGER DEFAULT 120,
    
    -- Step-specific settings
    step_config JSONB, -- Type-specific configuration
    validation_rules JSONB, -- Validation rules for this step
    
    -- UI/UX settings
    display_name VARCHAR(255),
    instructions TEXT,
    help_text TEXT,
    custom_ui_config JSONB,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Configuration rules - business rules for verification
CREATE TABLE configuration_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    configuration_id UUID NOT NULL REFERENCES verification_configurations(id) ON DELETE CASCADE,
    
    -- Rule details
    rule_name VARCHAR(255) NOT NULL,
    rule_type VARCHAR(100) NOT NULL, -- 'document_validation', 'face_quality', 'liveness_score', etc.
    rule_category VARCHAR(100), -- 'quality', 'security', 'compliance', etc.
    
    -- Rule configuration
    rule_logic JSONB NOT NULL, -- Rule conditions and logic
    error_message TEXT,
    warning_message TEXT,
    
    -- Rule behavior
    is_blocking BOOLEAN DEFAULT TRUE, -- If false, rule creates warning instead of failure
    severity VARCHAR(50) DEFAULT 'error' CHECK (severity IN ('info', 'warning', 'error', 'critical')),
    weight DECIMAL(3,2) DEFAULT 1.0, -- Weight in overall score calculation
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Configuration templates - reusable configuration templates
CREATE TABLE configuration_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE, -- NULL for global templates
    
    -- Template details
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100), -- 'kyc', 'basic_id', 'enhanced_verification', etc.
    industry VARCHAR(100), -- 'fintech', 'healthcare', 'gaming', etc.
    
    -- Template configuration
    template_config JSONB NOT NULL, -- Full configuration template
    
    -- Usage and popularity
    is_public BOOLEAN DEFAULT FALSE,
    usage_count INTEGER DEFAULT 0,
    rating DECIMAL(3,2),
    
    -- Versioning
    version VARCHAR(50) DEFAULT '1.0',
    is_latest BOOLEAN DEFAULT TRUE,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Configuration versions - version history
CREATE TABLE configuration_versions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    configuration_id UUID NOT NULL REFERENCES verification_configurations(id) ON DELETE CASCADE,
    
    -- Version details
    version_number VARCHAR(50) NOT NULL,
    version_name VARCHAR(255),
    change_summary TEXT,
    
    -- Configuration snapshot
    configuration_data JSONB NOT NULL, -- Full configuration at this version
    
    -- Deployment
    deployed_at TIMESTAMPTZ,
    rolled_back_at TIMESTAMPTZ,
    is_current BOOLEAN DEFAULT FALSE,
    
    -- Metadata
    created_by_user_id UUID REFERENCES users(id),
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Configuration analytics - usage and performance metrics
CREATE TABLE configuration_analytics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    configuration_id UUID NOT NULL REFERENCES verification_configurations(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Date dimensions
    date_used DATE NOT NULL,
    hour_used INTEGER NOT NULL,
    
    -- Usage metrics
    sessions_started INTEGER DEFAULT 0,
    sessions_completed INTEGER DEFAULT 0,
    sessions_failed INTEGER DEFAULT 0,
    sessions_abandoned INTEGER DEFAULT 0,
    
    -- Performance metrics
    avg_completion_time_seconds INTEGER,
    avg_quality_score DECIMAL(5,4),
    success_rate DECIMAL(5,4),
    
    -- Step-specific metrics
    step_metrics JSONB, -- Performance by step
    failure_reasons JSONB, -- Common failure reasons
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_verification_configurations_organization_id ON verification_configurations(organization_id);
CREATE INDEX idx_verification_configurations_status ON verification_configurations(status);
CREATE INDEX idx_verification_configurations_is_default ON verification_configurations(is_default);
CREATE INDEX idx_verification_configurations_created_by_user_id ON verification_configurations(created_by_user_id);

CREATE INDEX idx_configuration_steps_configuration_id ON configuration_steps(configuration_id);
CREATE INDEX idx_configuration_steps_step_type ON configuration_steps(step_type);
CREATE INDEX idx_configuration_steps_step_order ON configuration_steps(step_order);

CREATE INDEX idx_configuration_rules_configuration_id ON configuration_rules(configuration_id);
CREATE INDEX idx_configuration_rules_rule_type ON configuration_rules(rule_type);
CREATE INDEX idx_configuration_rules_is_active ON configuration_rules(is_active);

CREATE INDEX idx_configuration_templates_organization_id ON configuration_templates(organization_id);
CREATE INDEX idx_configuration_templates_category ON configuration_templates(category);
CREATE INDEX idx_configuration_templates_is_public ON configuration_templates(is_public);
CREATE INDEX idx_configuration_templates_is_active ON configuration_templates(is_active);

CREATE INDEX idx_configuration_versions_configuration_id ON configuration_versions(configuration_id);
CREATE INDEX idx_configuration_versions_is_current ON configuration_versions(is_current);

CREATE INDEX idx_configuration_analytics_configuration_id ON configuration_analytics(configuration_id);
CREATE INDEX idx_configuration_analytics_organization_id ON configuration_analytics(organization_id);
CREATE INDEX idx_configuration_analytics_date_used ON configuration_analytics(date_used);

-- Add foreign key constraint to verification_sessions
ALTER TABLE verification_sessions 
ADD CONSTRAINT fk_verification_sessions_configuration_id 
FOREIGN KEY (configuration_id) REFERENCES verification_configurations(id);

-- Apply update triggers
CREATE TRIGGER update_verification_configurations_updated_at BEFORE UPDATE ON verification_configurations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_configuration_rules_updated_at BEFORE UPDATE ON configuration_rules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_configuration_templates_updated_at BEFORE UPDATE ON configuration_templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column(); 