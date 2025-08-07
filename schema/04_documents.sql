-- AutoVerify Database Schema: Documents
-- This file contains document storage and verification tables

-- Drop existing tables in reverse dependency order
DROP TABLE IF EXISTS document_field_mappings CASCADE;
DROP TABLE IF EXISTS document_templates CASCADE;
DROP TABLE IF EXISTS document_verification_results CASCADE;
DROP TABLE IF EXISTS document_verification_rules CASCADE;
DROP TABLE IF EXISTS customer_documents CASCADE;
DROP TABLE IF EXISTS document_types CASCADE;

-- Document types configuration
CREATE TABLE document_types (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL, -- 'passport', 'driving_license', 'national_id', etc.
    display_name VARCHAR(255) NOT NULL,
    category VARCHAR(100) NOT NULL, -- 'identity', 'address_proof', 'income_proof', etc.
    country_code VARCHAR(3), -- ISO country code, NULL for international documents
    is_active BOOLEAN DEFAULT TRUE,
    validation_rules JSONB, -- Required fields, formats, etc.
    extraction_template JSONB, -- OCR field mappings
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Customer documents
CREATE TABLE customer_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    session_id UUID REFERENCES verification_sessions(id) ON DELETE SET NULL,
    document_type_id UUID REFERENCES document_types(id),
    
    -- Document metadata
    document_type VARCHAR(100) NOT NULL, -- Fallback if no document_type_id
    document_category VARCHAR(100),
    document_country VARCHAR(100),
    document_number VARCHAR(255),
    
    -- Document details
    issue_date DATE,
    expiry_date DATE,
    issuing_authority VARCHAR(255),
    place_of_issue VARCHAR(255),
    
    -- Verification status
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'verified', 'failed', 'expired', 'rejected')),
    verification_method VARCHAR(100), -- 'ocr', 'manual', 'api_check', etc.
    verification_score DECIMAL(5,4),
    
    -- Processing results
    extracted_data JSONB, -- OCR extracted fields
    quality_checks JSONB, -- Image quality, tampering detection, etc.
    security_checks JSONB, -- Forgery detection, security features
    
    -- Files
    front_image_url VARCHAR(500),
    back_image_url VARCHAR(500),
    additional_images JSONB, -- Array of additional image URLs
    
    -- Processing metadata
    processed_at TIMESTAMPTZ,
    verified_at TIMESTAMPTZ,
    verified_by_user_id UUID REFERENCES users(id),
    
    -- Failure information
    failure_reasons TEXT,
    failure_codes VARCHAR(255),
    
    -- Retention and compliance
    retention_expires_at TIMESTAMPTZ,
    is_sensitive BOOLEAN DEFAULT TRUE,
    compliance_flags JSONB,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document verification rules
CREATE TABLE document_verification_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    document_type VARCHAR(100) NOT NULL,
    country_code VARCHAR(3),
    
    -- Rule configuration
    rule_name VARCHAR(255) NOT NULL,
    rule_type VARCHAR(100) NOT NULL, -- 'ocr_field', 'security_feature', 'format_check', etc.
    rule_config JSONB NOT NULL,
    is_mandatory BOOLEAN DEFAULT TRUE,
    weight DECIMAL(3,2) DEFAULT 1.0, -- Weight in overall verification score
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    created_by_user_id UUID REFERENCES users(id),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document verification results
CREATE TABLE document_verification_results (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    document_id UUID NOT NULL REFERENCES customer_documents(id) ON DELETE CASCADE,
    rule_id UUID REFERENCES document_verification_rules(id),
    
    -- Verification details
    check_type VARCHAR(100) NOT NULL,
    check_name VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL CHECK (status IN ('passed', 'failed', 'warning', 'not_applicable')),
    score DECIMAL(5,4),
    confidence DECIMAL(5,4),
    
    -- Results
    expected_value TEXT,
    actual_value TEXT,
    result_data JSONB,
    
    -- Error information
    error_code VARCHAR(100),
    error_message TEXT,
    
    -- Processing metadata
    processing_time_ms INTEGER,
    provider VARCHAR(100), -- OCR provider, API service, etc.
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document templates for OCR
CREATE TABLE document_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID REFERENCES organizations(id) ON DELETE CASCADE,
    document_type VARCHAR(100) NOT NULL,
    country_code VARCHAR(3) NOT NULL,
    version VARCHAR(50) DEFAULT '1.0',
    
    -- Template configuration
    name VARCHAR(255) NOT NULL,
    description TEXT,
    template_data JSONB NOT NULL, -- Field coordinates, patterns, etc.
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    is_default BOOLEAN DEFAULT FALSE,
    
    -- Usage tracking
    usage_count INTEGER DEFAULT 0,
    success_rate DECIMAL(5,4),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Document field mappings
CREATE TABLE document_field_mappings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    template_id UUID NOT NULL REFERENCES document_templates(id) ON DELETE CASCADE,
    field_name VARCHAR(100) NOT NULL, -- 'first_name', 'last_name', 'document_number', etc.
    field_type VARCHAR(50) NOT NULL, -- 'text', 'date', 'number', 'boolean'
    
    -- Extraction configuration
    extraction_method VARCHAR(100), -- 'ocr_zone', 'pattern_match', 'barcode', etc.
    coordinates JSONB, -- X, Y coordinates for OCR zone
    validation_pattern VARCHAR(500), -- Regex pattern for validation
    
    -- Processing options
    is_required BOOLEAN DEFAULT TRUE,
    preprocessing_rules JSONB, -- Text cleaning, normalization rules
    confidence_threshold DECIMAL(3,2) DEFAULT 0.8,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_document_types_organization_id ON document_types(organization_id);
CREATE INDEX idx_document_types_category ON document_types(category);
CREATE INDEX idx_document_types_country_code ON document_types(country_code);

CREATE INDEX idx_customer_documents_customer_id ON customer_documents(customer_id);
CREATE INDEX idx_customer_documents_session_id ON customer_documents(session_id);
CREATE INDEX idx_customer_documents_document_type ON customer_documents(document_type);
CREATE INDEX idx_customer_documents_status ON customer_documents(status);
CREATE INDEX idx_customer_documents_document_country ON customer_documents(document_country);
CREATE INDEX idx_customer_documents_created_at ON customer_documents(created_at);

CREATE INDEX idx_document_verification_rules_organization_id ON document_verification_rules(organization_id);
CREATE INDEX idx_document_verification_rules_document_type ON document_verification_rules(document_type);
CREATE INDEX idx_document_verification_rules_is_active ON document_verification_rules(is_active);

CREATE INDEX idx_document_verification_results_document_id ON document_verification_results(document_id);
CREATE INDEX idx_document_verification_results_rule_id ON document_verification_results(rule_id);
CREATE INDEX idx_document_verification_results_status ON document_verification_results(status);

CREATE INDEX idx_document_templates_organization_id ON document_templates(organization_id);
CREATE INDEX idx_document_templates_document_type ON document_templates(document_type);
CREATE INDEX idx_document_templates_country_code ON document_templates(country_code);
CREATE INDEX idx_document_templates_is_active ON document_templates(is_active);

CREATE INDEX idx_document_field_mappings_template_id ON document_field_mappings(template_id);
CREATE INDEX idx_document_field_mappings_field_name ON document_field_mappings(field_name);

-- Apply update triggers
CREATE TRIGGER update_document_types_updated_at BEFORE UPDATE ON document_types
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_customer_documents_updated_at BEFORE UPDATE ON customer_documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_document_verification_rules_updated_at BEFORE UPDATE ON document_verification_rules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_document_templates_updated_at BEFORE UPDATE ON document_templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column(); 