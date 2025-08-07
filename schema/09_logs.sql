-- AutoVerify Database Schema: Logs
-- This file contains activity logging and audit trail tables

-- Drop existing tables in reverse dependency order
DROP TABLE IF EXISTS webhook_logs CASCADE;
DROP TABLE IF EXISTS error_logs CASCADE;
DROP TABLE IF EXISTS performance_logs CASCADE;
DROP TABLE IF EXISTS security_events CASCADE;
DROP TABLE IF EXISTS system_logs CASCADE;
DROP TABLE IF EXISTS activity_logs CASCADE;

-- Activity logs - comprehensive audit trail
CREATE TABLE activity_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Actor information
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    api_key_id UUID REFERENCES api_keys(id) ON DELETE SET NULL,
    actor_type VARCHAR(50) NOT NULL CHECK (actor_type IN ('user', 'api_key', 'system', 'webhook')),
    actor_name VARCHAR(255), -- Display name for the actor
    
    -- Action details
    action VARCHAR(100) NOT NULL, -- 'create', 'update', 'delete', 'verify', 'login', etc.
    resource_type VARCHAR(100) NOT NULL, -- 'customer', 'session', 'configuration', 'user', etc.
    resource_id UUID,
    resource_name VARCHAR(255),
    
    -- Event details
    event_type VARCHAR(100) NOT NULL, -- 'verification_started', 'document_uploaded', 'user_created', etc.
    event_category VARCHAR(50) DEFAULT 'general', -- 'security', 'verification', 'billing', 'admin'
    severity VARCHAR(50) DEFAULT 'info' CHECK (severity IN ('debug', 'info', 'warning', 'error', 'critical')),
    
    -- Descriptive information
    title VARCHAR(255) NOT NULL,
    description TEXT,
    
    -- Context and metadata
    context JSONB, -- Additional context data
    changes JSONB, -- Before/after values for updates
    metadata JSONB, -- Additional metadata
    
    -- Request information
    ip_address INET,
    user_agent TEXT,
    request_id VARCHAR(255),
    session_id VARCHAR(255), -- HTTP session, not verification session
    
    -- Status and outcome
    status VARCHAR(50) DEFAULT 'completed' CHECK (status IN ('started', 'completed', 'failed', 'cancelled')),
    error_message TEXT,
    
    -- Timing
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    duration_ms INTEGER,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- System logs - application and system events
CREATE TABLE system_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Log details
    level VARCHAR(20) NOT NULL CHECK (level IN ('DEBUG', 'INFO', 'WARN', 'ERROR', 'FATAL')),
    logger_name VARCHAR(255) NOT NULL, -- Component or service name
    message TEXT NOT NULL,
    
    -- Context
    thread_name VARCHAR(100),
    class_name VARCHAR(255),
    method_name VARCHAR(100),
    line_number INTEGER,
    
    -- Exception details (if applicable)
    exception_class VARCHAR(255),
    exception_message TEXT,
    stack_trace TEXT,
    
    -- Request context
    request_id VARCHAR(255),
    correlation_id VARCHAR(255),
    
    -- Additional data
    properties JSONB,
    
    -- Timing
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Security events - security-related events
CREATE TABLE security_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Event details
    event_type VARCHAR(100) NOT NULL, -- 'login_attempt', 'password_change', 'api_key_created', etc.
    event_subtype VARCHAR(100), -- 'successful', 'failed', 'suspicious', etc.
    severity VARCHAR(50) DEFAULT 'medium' CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    
    -- Actor information
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    api_key_id UUID REFERENCES api_keys(id) ON DELETE SET NULL,
    actor_identifier VARCHAR(255), -- Email, API key prefix, etc.
    
    -- Source information
    ip_address INET,
    user_agent TEXT,
    geolocation JSONB, -- Country, city, etc.
    
    -- Event details
    description TEXT NOT NULL,
    details JSONB, -- Additional event-specific details
    
    -- Risk assessment
    risk_score DECIMAL(3,2), -- 0.00 to 1.00
    risk_factors TEXT, -- JSON array of risk factors
    
    -- Response and mitigation
    action_taken VARCHAR(100), -- 'none', 'blocked', 'flagged', 'locked_account', etc.
    response_details TEXT,
    
    -- Investigation
    investigated BOOLEAN DEFAULT FALSE,
    investigation_notes TEXT,
    false_positive BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Performance logs - performance monitoring
CREATE TABLE performance_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Operation details
    operation_type VARCHAR(100) NOT NULL, -- 'api_request', 'verification_process', 'document_ocr', etc.
    operation_name VARCHAR(255) NOT NULL,
    
    -- Performance metrics
    duration_ms INTEGER NOT NULL,
    cpu_time_ms INTEGER,
    memory_used_mb INTEGER,
    
    -- Request details
    request_id VARCHAR(255),
    session_id UUID REFERENCES verification_sessions(id) ON DELETE SET NULL,
    api_key_id UUID REFERENCES api_keys(id) ON DELETE SET NULL,
    
    -- Context
    endpoint VARCHAR(255),
    method VARCHAR(10),
    status_code INTEGER,
    
    -- Additional metrics
    database_queries INTEGER DEFAULT 0,
    database_time_ms INTEGER DEFAULT 0,
    external_api_calls INTEGER DEFAULT 0,
    external_api_time_ms INTEGER DEFAULT 0,
    
    -- Metadata
    metadata JSONB,
    
    -- Date dimensions for reporting
    date_created DATE NOT NULL DEFAULT CURRENT_DATE,
    hour_created INTEGER NOT NULL DEFAULT EXTRACT(HOUR FROM NOW()),
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Error logs - application errors and exceptions
CREATE TABLE error_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Error details
    error_type VARCHAR(100) NOT NULL, -- 'validation_error', 'processing_error', 'system_error', etc.
    error_code VARCHAR(50),
    error_message TEXT NOT NULL,
    
    -- Context
    component VARCHAR(100), -- Which component/service generated the error
    operation VARCHAR(100), -- What operation was being performed
    
    -- Request context
    request_id VARCHAR(255),
    session_id UUID REFERENCES verification_sessions(id) ON DELETE SET NULL,
    user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    api_key_id UUID REFERENCES api_keys(id) ON DELETE SET NULL,
    
    -- Technical details
    exception_class VARCHAR(255),
    stack_trace TEXT,
    
    -- Additional context
    input_data JSONB, -- Sanitized input data that caused the error
    environment_info JSONB, -- Server, version, etc.
    
    -- Resolution tracking
    resolved BOOLEAN DEFAULT FALSE,
    resolution_notes TEXT,
    resolved_at TIMESTAMPTZ,
    resolved_by_user_id UUID REFERENCES users(id),
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Webhook logs - webhook delivery tracking
CREATE TABLE webhook_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Webhook details
    webhook_url VARCHAR(500) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    event_id UUID, -- ID of the event that triggered the webhook
    
    -- Delivery attempt
    attempt_number INTEGER DEFAULT 1,
    max_attempts INTEGER DEFAULT 3,
    
    -- Request details
    request_headers JSONB,
    request_payload JSONB,
    request_timestamp TIMESTAMPTZ DEFAULT NOW(),
    
    -- Response details
    response_status_code INTEGER,
    response_headers JSONB,
    response_body TEXT,
    response_time_ms INTEGER,
    
    -- Status
    delivery_status VARCHAR(50) DEFAULT 'pending' CHECK (delivery_status IN ('pending', 'delivered', 'failed', 'retrying', 'abandoned')),
    
    -- Error handling
    error_message TEXT,
    next_retry_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_activity_logs_organization_id ON activity_logs(organization_id);
CREATE INDEX idx_activity_logs_user_id ON activity_logs(user_id);
CREATE INDEX idx_activity_logs_api_key_id ON activity_logs(api_key_id);
CREATE INDEX idx_activity_logs_action ON activity_logs(action);
CREATE INDEX idx_activity_logs_resource_type ON activity_logs(resource_type);
CREATE INDEX idx_activity_logs_resource_id ON activity_logs(resource_id);
CREATE INDEX idx_activity_logs_event_type ON activity_logs(event_type);
CREATE INDEX idx_activity_logs_event_category ON activity_logs(event_category);
CREATE INDEX idx_activity_logs_severity ON activity_logs(severity);
CREATE INDEX idx_activity_logs_created_at ON activity_logs(created_at);
CREATE INDEX idx_activity_logs_ip_address ON activity_logs(ip_address);

CREATE INDEX idx_system_logs_level ON system_logs(level);
CREATE INDEX idx_system_logs_logger_name ON system_logs(logger_name);
CREATE INDEX idx_system_logs_timestamp ON system_logs(timestamp);
CREATE INDEX idx_system_logs_request_id ON system_logs(request_id);

CREATE INDEX idx_security_events_organization_id ON security_events(organization_id);
CREATE INDEX idx_security_events_event_type ON security_events(event_type);
CREATE INDEX idx_security_events_severity ON security_events(severity);
CREATE INDEX idx_security_events_user_id ON security_events(user_id);
CREATE INDEX idx_security_events_ip_address ON security_events(ip_address);
CREATE INDEX idx_security_events_created_at ON security_events(created_at);

CREATE INDEX idx_performance_logs_organization_id ON performance_logs(organization_id);
CREATE INDEX idx_performance_logs_operation_type ON performance_logs(operation_type);
CREATE INDEX idx_performance_logs_session_id ON performance_logs(session_id);
CREATE INDEX idx_performance_logs_date_created ON performance_logs(date_created);
CREATE INDEX idx_performance_logs_duration_ms ON performance_logs(duration_ms);

CREATE INDEX idx_error_logs_organization_id ON error_logs(organization_id);
CREATE INDEX idx_error_logs_error_type ON error_logs(error_type);
CREATE INDEX idx_error_logs_session_id ON error_logs(session_id);
CREATE INDEX idx_error_logs_resolved ON error_logs(resolved);
CREATE INDEX idx_error_logs_created_at ON error_logs(created_at);

CREATE INDEX idx_webhook_logs_organization_id ON webhook_logs(organization_id);
CREATE INDEX idx_webhook_logs_event_type ON webhook_logs(event_type);
CREATE INDEX idx_webhook_logs_delivery_status ON webhook_logs(delivery_status);
CREATE INDEX idx_webhook_logs_next_retry_at ON webhook_logs(next_retry_at);
CREATE INDEX idx_webhook_logs_created_at ON webhook_logs(created_at); 