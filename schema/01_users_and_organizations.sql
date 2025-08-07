-- AutoVerify Database Schema: Users and Organizations
-- This file contains the core user management and organization tables

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Drop existing tables in reverse dependency order
DROP TABLE IF EXISTS business_signup_process CASCADE;
DROP TABLE IF EXISTS organization_settings CASCADE;
DROP TABLE IF EXISTS user_invitations CASCADE;
DROP TABLE IF EXISTS email_verification_tokens CASCADE;
DROP TABLE IF EXISTS password_reset_tokens CASCADE;
DROP TABLE IF EXISTS user_sessions CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS organizations CASCADE;

-- Organizations table (Business entities that merchants sign up with)
CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Core business information (captured during signup)
    business_name VARCHAR(255) NOT NULL,
    business_type VARCHAR(100), -- 'sole_proprietorship', 'partnership', 'corporation', 'llc', etc.
    industry_category VARCHAR(100), -- 'fintech', 'e-commerce', 'healthcare', etc.
    business_description TEXT,
    
    -- Legal business information
    registration_number VARCHAR(100), -- Business registration/tax ID
    tax_id VARCHAR(100),
    country VARCHAR(100) NOT NULL,
    state_province VARCHAR(100),
    city VARCHAR(100),
    business_address TEXT,
    postal_code VARCHAR(20),
    
    -- Contact information
    business_phone VARCHAR(50),
    business_email VARCHAR(255),
    website VARCHAR(255),
    
    -- Business verification status
    business_verification_status VARCHAR(50) DEFAULT 'pending' CHECK (business_verification_status IN ('pending', 'verified', 'rejected', 'needs_review')),
    business_verification_notes TEXT,
    business_verified_at TIMESTAMPTZ,
    
    -- Platform status
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'suspended', 'pending_verification')),
    
    -- Billing and account settings
    wallet_balance DECIMAL(15,2) DEFAULT 0.00,
    payment_threshold DECIMAL(15,2) DEFAULT 5000.00,
    currency VARCHAR(3) DEFAULT 'NGN',
    timezone VARCHAR(100) DEFAULT 'UTC',
    
    -- Branding
    business_logo_url VARCHAR(500),
    brand_color VARCHAR(7), -- Hex color code
    
    -- Compliance and risk
    risk_level VARCHAR(50) DEFAULT 'low' CHECK (risk_level IN ('very_low', 'low', 'medium', 'high', 'very_high')),
    compliance_status VARCHAR(50) DEFAULT 'pending' CHECK (compliance_status IN ('pending', 'compliant', 'non_compliant', 'under_review')),
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Users table (Merchants and their team members)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Personal information
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    phone VARCHAR(50),
    
    -- Role in the business
    role VARCHAR(50) NOT NULL DEFAULT 'merchant' CHECK (role IN ('merchant', 'superadmin')),
    is_business_owner BOOLEAN DEFAULT FALSE, -- Primary merchant who signed up the business
    job_title VARCHAR(100), -- Their role in the business
    
    -- Account status
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('active', 'inactive', 'pending', 'suspended')),
    
    -- Security and verification
    email_verified_at TIMESTAMPTZ,
    phone_verified_at TIMESTAMPTZ,
    two_factor_enabled BOOLEAN DEFAULT FALSE,
    
    -- Activity tracking
    last_login_at TIMESTAMPTZ,
    avatar_url VARCHAR(500),
    
    -- Settings and preferences
    preferences JSONB DEFAULT '{}',
    notification_settings JSONB DEFAULT '{}',
    
    -- Timestamps
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- User sessions table for authentication
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    session_token VARCHAR(255) UNIQUE NOT NULL,
    device_info TEXT,
    ip_address INET,
    user_agent TEXT,
    expires_at TIMESTAMPTZ NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Password reset tokens
CREATE TABLE password_reset_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Email verification tokens
CREATE TABLE email_verification_tokens (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token VARCHAR(255) UNIQUE NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- User invitations
CREATE TABLE user_invitations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    invited_by_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    email VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'merchant' CHECK (role IN ('merchant', 'superadmin')),
    token VARCHAR(255) UNIQUE NOT NULL,
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired', 'cancelled')),
    expires_at TIMESTAMPTZ NOT NULL,
    accepted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Organization settings
CREATE TABLE organization_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID UNIQUE NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    branding JSONB DEFAULT '{}', -- Logo, colors, custom domain, etc.
    notification_preferences JSONB DEFAULT '{}',
    security_settings JSONB DEFAULT '{}', -- 2FA requirements, session timeout, etc.
    webhook_settings JSONB DEFAULT '{}',
    integration_settings JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Business signup tracking - tracks the signup process completion
CREATE TABLE business_signup_process (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID UNIQUE NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    merchant_user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    
    -- Signup process tracking
    business_info_completed BOOLEAN DEFAULT FALSE,
    merchant_info_completed BOOLEAN DEFAULT FALSE,
    email_verification_completed BOOLEAN DEFAULT FALSE,
    phone_verification_completed BOOLEAN DEFAULT FALSE,
    documents_submitted BOOLEAN DEFAULT FALSE,
    business_verification_completed BOOLEAN DEFAULT FALSE,
    signup_completed BOOLEAN DEFAULT FALSE,
    
    -- Signup metadata
    signup_source VARCHAR(100), -- 'website', 'referral', 'api', etc.
    referral_code VARCHAR(100),
    marketing_campaign VARCHAR(100),
    signup_ip_address INET,
    signup_user_agent TEXT,
    
    -- Important timestamps
    signup_started_at TIMESTAMPTZ DEFAULT NOW(),
    signup_completed_at TIMESTAMPTZ,
    business_verification_requested_at TIMESTAMPTZ,
    first_api_call_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_organizations_business_name ON organizations(business_name);
CREATE INDEX idx_organizations_business_type ON organizations(business_type);
CREATE INDEX idx_organizations_industry_category ON organizations(industry_category);
CREATE INDEX idx_organizations_country ON organizations(country);
CREATE INDEX idx_organizations_business_verification_status ON organizations(business_verification_status);
CREATE INDEX idx_organizations_status ON organizations(status);
CREATE INDEX idx_organizations_risk_level ON organizations(risk_level);
CREATE INDEX idx_organizations_compliance_status ON organizations(compliance_status);
CREATE INDEX idx_organizations_created_at ON organizations(created_at);

CREATE INDEX idx_users_organization_id ON users(organization_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_status ON users(status);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_is_business_owner ON users(is_business_owner);
CREATE INDEX idx_users_email_verified ON users(email_verified_at);

CREATE INDEX idx_business_signup_organization_id ON business_signup_process(organization_id);
CREATE INDEX idx_business_signup_merchant_user_id ON business_signup_process(merchant_user_id);
CREATE INDEX idx_business_signup_completed ON business_signup_process(signup_completed);
CREATE INDEX idx_business_signup_source ON business_signup_process(signup_source);

CREATE INDEX idx_user_sessions_user_id ON user_sessions(user_id);
CREATE INDEX idx_user_sessions_expires_at ON user_sessions(expires_at);
CREATE INDEX idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);
CREATE INDEX idx_password_reset_tokens_token ON password_reset_tokens(token);
CREATE INDEX idx_email_verification_tokens_user_id ON email_verification_tokens(user_id);
CREATE INDEX idx_user_invitations_organization_id ON user_invitations(organization_id);
CREATE INDEX idx_user_invitations_email ON user_invitations(email);

-- Update timestamps trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply update triggers
CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON organizations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_organization_settings_updated_at BEFORE UPDATE ON organization_settings
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_business_signup_process_updated_at BEFORE UPDATE ON business_signup_process
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column(); 