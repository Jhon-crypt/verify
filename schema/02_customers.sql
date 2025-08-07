-- AutoVerify Database Schema: Customers
-- This file contains customer and verification data tables

-- Drop existing tables in reverse dependency order
DROP TABLE IF EXISTS customer_risk_assessments CASCADE;
DROP TABLE IF EXISTS customer_tag_assignments CASCADE;
DROP TABLE IF EXISTS customer_tags CASCADE;
DROP TABLE IF EXISTS customer_notes CASCADE;
DROP TABLE IF EXISTS customer_verification_history CASCADE;
DROP TABLE IF EXISTS customer_addresses CASCADE;
DROP TABLE IF EXISTS customers CASCADE;

-- Customers table - stores customer information
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    external_id VARCHAR(255), -- Client's customer ID
    full_name VARCHAR(255) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    date_of_birth DATE,
    gender VARCHAR(20) CHECK (gender IN ('male', 'female', 'other', 'prefer_not_to_say')),
    nationality VARCHAR(100),
    language VARCHAR(10) DEFAULT 'en',
    timezone VARCHAR(100),
    avatar_url VARCHAR(500),
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'failed', 'suspended', 'expired')),
    overall_score DECIMAL(5,4), -- Overall verification score
    verification_level VARCHAR(50) DEFAULT 'none' CHECK (verification_level IN ('none', 'basic', 'standard', 'enhanced')),
    metadata JSONB DEFAULT '{}', -- Additional custom data
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    verified_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ
);

-- Customer addresses
CREATE TABLE customer_addresses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    type VARCHAR(50) NOT NULL DEFAULT 'primary' CHECK (type IN ('primary', 'secondary', 'billing', 'shipping')),
    address_line_1 VARCHAR(255) NOT NULL,
    address_line_2 VARCHAR(255),
    city VARCHAR(100),
    state_province VARCHAR(100),
    postal_code VARCHAR(20),
    country VARCHAR(100) NOT NULL,
    area VARCHAR(100),
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    is_verified BOOLEAN DEFAULT FALSE,
    verification_method VARCHAR(100),
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Customer verification history
CREATE TABLE customer_verification_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    verification_type VARCHAR(100) NOT NULL, -- 'identity', 'address', 'phone', 'email', etc.
    status VARCHAR(50) NOT NULL CHECK (status IN ('pending', 'passed', 'failed', 'expired')),
    score DECIMAL(5,4),
    method VARCHAR(100), -- 'manual', 'automatic', 'api', etc.
    provider VARCHAR(100), -- External verification provider
    reference_id VARCHAR(255), -- External provider reference
    result_data JSONB, -- Detailed verification results
    failure_reasons TEXT[],
    notes TEXT,
    verified_by_user_id UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Customer notes and comments
CREATE TABLE customer_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE SET NULL,
    note TEXT NOT NULL,
    is_internal BOOLEAN DEFAULT TRUE, -- Internal vs customer-visible notes
    category VARCHAR(100), -- 'general', 'verification', 'support', etc.
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Customer tags for organization and filtering
CREATE TABLE customer_tags (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    color VARCHAR(7) DEFAULT '#6366F1', -- Hex color code
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Customer tag assignments
CREATE TABLE customer_tag_assignments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    tag_id UUID NOT NULL REFERENCES customer_tags(id) ON DELETE CASCADE,
    assigned_by_user_id UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(customer_id, tag_id)
);

-- Customer risk scores and assessments
CREATE TABLE customer_risk_assessments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    risk_level VARCHAR(50) NOT NULL CHECK (risk_level IN ('very_low', 'low', 'medium', 'high', 'very_high')),
    risk_score DECIMAL(5,4) NOT NULL, -- 0.0000 to 1.0000
    assessment_type VARCHAR(100) NOT NULL, -- 'automated', 'manual', 'periodic_review'
    factors JSONB, -- Risk factors and their weights
    recommendations TEXT[],
    assessed_by_user_id UUID REFERENCES users(id),
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_customers_organization_id ON customers(organization_id);
CREATE INDEX idx_customers_external_id ON customers(external_id);
CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_customers_status ON customers(status);
CREATE INDEX idx_customers_verification_level ON customers(verification_level);
CREATE INDEX idx_customers_created_at ON customers(created_at);

CREATE INDEX idx_customer_addresses_customer_id ON customer_addresses(customer_id);
CREATE INDEX idx_customer_addresses_type ON customer_addresses(type);
CREATE INDEX idx_customer_addresses_country ON customer_addresses(country);

CREATE INDEX idx_customer_verification_history_customer_id ON customer_verification_history(customer_id);
CREATE INDEX idx_customer_verification_history_type ON customer_verification_history(verification_type);
CREATE INDEX idx_customer_verification_history_status ON customer_verification_history(status);
CREATE INDEX idx_customer_verification_history_created_at ON customer_verification_history(created_at);

CREATE INDEX idx_customer_notes_customer_id ON customer_notes(customer_id);
CREATE INDEX idx_customer_notes_user_id ON customer_notes(user_id);
CREATE INDEX idx_customer_notes_category ON customer_notes(category);

CREATE INDEX idx_customer_tags_organization_id ON customer_tags(organization_id);
CREATE INDEX idx_customer_tag_assignments_customer_id ON customer_tag_assignments(customer_id);
CREATE INDEX idx_customer_tag_assignments_tag_id ON customer_tag_assignments(tag_id);

CREATE INDEX idx_customer_risk_assessments_customer_id ON customer_risk_assessments(customer_id);
CREATE INDEX idx_customer_risk_assessments_risk_level ON customer_risk_assessments(risk_level);
CREATE INDEX idx_customer_risk_assessments_expires_at ON customer_risk_assessments(expires_at);

-- Apply update triggers
CREATE TRIGGER update_customers_updated_at BEFORE UPDATE ON customers
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_customer_addresses_updated_at BEFORE UPDATE ON customer_addresses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column(); 