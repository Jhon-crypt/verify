-- AutoVerify Database Schema: API Keys
-- This file contains API key management tables

-- Drop existing tables in reverse dependency order
DROP TABLE IF EXISTS api_endpoints CASCADE;
DROP TABLE IF EXISTS api_key_permissions CASCADE;
DROP TABLE IF EXISTS api_key_rate_limits CASCADE;
DROP TABLE IF EXISTS api_key_usage_logs CASCADE;
DROP TABLE IF EXISTS api_keys CASCADE;

-- API keys - authentication tokens for API access
CREATE TABLE api_keys (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Key details
    name VARCHAR(255) NOT NULL,
    key_hash VARCHAR(255) UNIQUE NOT NULL, -- Hashed version of the actual key
    key_prefix VARCHAR(20) NOT NULL, -- First few characters for identification
    
    -- Permissions and scope
    permissions JSONB DEFAULT '{}', -- Specific permissions granted to this key
    allowed_endpoints TEXT, -- JSON array of allowed API endpoints
    rate_limit_per_minute INTEGER DEFAULT 100,
    rate_limit_per_hour INTEGER DEFAULT 1000,
    rate_limit_per_day INTEGER DEFAULT 10000,
    
    -- IP restrictions
    allowed_ips TEXT, -- JSON array of allowed IP addresses/ranges
    
    -- Status and lifecycle
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'revoked', 'expired')),
    expires_at TIMESTAMPTZ,
    
    -- Usage tracking
    last_used_at TIMESTAMPTZ,
    last_used_ip INET,
    total_requests INTEGER DEFAULT 0,
    
    -- Security
    created_by_user_id UUID REFERENCES users(id),
    revoked_by_user_id UUID REFERENCES users(id),
    revoked_at TIMESTAMPTZ,
    revocation_reason TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- API key usage logs - detailed usage tracking
CREATE TABLE api_key_usage_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    api_key_id UUID NOT NULL REFERENCES api_keys(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Request details
    endpoint VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL,
    request_timestamp TIMESTAMPTZ DEFAULT NOW(),
    
    -- Response details
    http_status_code INTEGER,
    response_time_ms INTEGER,
    
    -- Request metadata
    ip_address INET,
    user_agent TEXT,
    request_id VARCHAR(255), -- Unique request identifier
    
    -- Rate limiting
    rate_limit_remaining INTEGER,
    rate_limit_reset_at TIMESTAMPTZ,
    
    -- Error tracking
    error_code VARCHAR(100),
    error_message TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- API key rate limits - current rate limit status
CREATE TABLE api_key_rate_limits (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    api_key_id UUID UNIQUE NOT NULL REFERENCES api_keys(id) ON DELETE CASCADE,
    
    -- Current usage counters
    requests_this_minute INTEGER DEFAULT 0,
    requests_this_hour INTEGER DEFAULT 0,
    requests_this_day INTEGER DEFAULT 0,
    
    -- Reset timestamps
    minute_reset_at TIMESTAMPTZ DEFAULT NOW(),
    hour_reset_at TIMESTAMPTZ DEFAULT NOW(),
    day_reset_at TIMESTAMPTZ DEFAULT NOW(),
    
    -- Last request tracking
    last_request_at TIMESTAMPTZ,
    
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- API key permissions - granular permission system
CREATE TABLE api_key_permissions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    api_key_id UUID NOT NULL REFERENCES api_keys(id) ON DELETE CASCADE,
    
    -- Permission details
    resource VARCHAR(100) NOT NULL, -- 'sessions', 'customers', 'configurations', etc.
    action VARCHAR(50) NOT NULL, -- 'read', 'write', 'delete', 'create'
    scope VARCHAR(100), -- Additional scope restrictions
    
    -- Conditions
    conditions JSONB, -- Additional conditions for this permission
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    
    UNIQUE(api_key_id, resource, action)
);

-- API endpoints - catalog of available endpoints
CREATE TABLE api_endpoints (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Endpoint details
    path VARCHAR(255) UNIQUE NOT NULL,
    method VARCHAR(10) NOT NULL,
    description TEXT,
    
    -- Categorization
    category VARCHAR(100), -- 'verification', 'customer_management', 'billing', etc.
    version VARCHAR(20) DEFAULT 'v1',
    
    -- Access control
    requires_authentication BOOLEAN DEFAULT TRUE,
    required_permissions TEXT, -- JSON array of required permissions
    
    -- Rate limiting
    default_rate_limit_per_minute INTEGER DEFAULT 60,
    default_rate_limit_per_hour INTEGER DEFAULT 1000,
    
    -- Billing
    is_billable BOOLEAN DEFAULT TRUE,
    cost_per_call DECIMAL(10,4) DEFAULT 0.01,
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    is_deprecated BOOLEAN DEFAULT FALSE,
    deprecation_date DATE,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_api_keys_organization_id ON api_keys(organization_id);
CREATE INDEX idx_api_keys_key_hash ON api_keys(key_hash);
CREATE INDEX idx_api_keys_key_prefix ON api_keys(key_prefix);
CREATE INDEX idx_api_keys_status ON api_keys(status);
CREATE INDEX idx_api_keys_created_by_user_id ON api_keys(created_by_user_id);
CREATE INDEX idx_api_keys_last_used_at ON api_keys(last_used_at);

CREATE INDEX idx_api_key_usage_logs_api_key_id ON api_key_usage_logs(api_key_id);
CREATE INDEX idx_api_key_usage_logs_organization_id ON api_key_usage_logs(organization_id);
CREATE INDEX idx_api_key_usage_logs_request_timestamp ON api_key_usage_logs(request_timestamp);
CREATE INDEX idx_api_key_usage_logs_endpoint ON api_key_usage_logs(endpoint);
CREATE INDEX idx_api_key_usage_logs_ip_address ON api_key_usage_logs(ip_address);

CREATE INDEX idx_api_key_rate_limits_api_key_id ON api_key_rate_limits(api_key_id);
CREATE INDEX idx_api_key_rate_limits_last_request_at ON api_key_rate_limits(last_request_at);

CREATE INDEX idx_api_key_permissions_api_key_id ON api_key_permissions(api_key_id);
CREATE INDEX idx_api_key_permissions_resource ON api_key_permissions(resource);
CREATE INDEX idx_api_key_permissions_action ON api_key_permissions(action);

CREATE INDEX idx_api_endpoints_path ON api_endpoints(path);
CREATE INDEX idx_api_endpoints_category ON api_endpoints(category);
CREATE INDEX idx_api_endpoints_is_active ON api_endpoints(is_active);
CREATE INDEX idx_api_endpoints_is_billable ON api_endpoints(is_billable);

-- Apply update triggers
CREATE TRIGGER update_api_keys_updated_at BEFORE UPDATE ON api_keys
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_api_key_rate_limits_updated_at BEFORE UPDATE ON api_key_rate_limits
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_api_endpoints_updated_at BEFORE UPDATE ON api_endpoints
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column(); 