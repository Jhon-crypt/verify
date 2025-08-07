-- AutoVerify Database Schema: Billing
-- This file contains billing, payment, and wallet management tables

-- Drop existing tables in reverse dependency order
DROP TABLE IF EXISTS billing_alerts CASCADE;
DROP TABLE IF EXISTS payment_methods CASCADE;
DROP TABLE IF EXISTS invoice_line_items CASCADE;
DROP TABLE IF EXISTS invoices CASCADE;
DROP TABLE IF EXISTS organization_subscriptions CASCADE;
DROP TABLE IF EXISTS billing_plans CASCADE;
DROP TABLE IF EXISTS api_usage CASCADE;
DROP TABLE IF EXISTS wallet_transactions CASCADE;

-- Wallet transactions - all financial transactions
CREATE TABLE wallet_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Transaction details
    transaction_type VARCHAR(50) NOT NULL CHECK (transaction_type IN ('credit', 'debit', 'refund', 'adjustment')),
    amount DECIMAL(15,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'NGN',
    
    -- Transaction metadata
    reference_number VARCHAR(255) UNIQUE NOT NULL,
    external_reference VARCHAR(255), -- Payment gateway reference
    description TEXT,
    
    -- Status tracking
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN ('pending', 'processing', 'successful', 'failed', 'cancelled', 'refunded')),
    
    -- Related entities
    session_id UUID REFERENCES verification_sessions(id),
    invoice_id UUID, -- Will reference invoices table
    payment_method_id UUID, -- Will reference payment_methods table
    
    -- Balance tracking
    balance_before DECIMAL(15,2) NOT NULL,
    balance_after DECIMAL(15,2) NOT NULL,
    
    -- Processing metadata
    processed_at TIMESTAMPTZ,
    gateway_response JSONB,
    failure_reason TEXT,
    
    -- Timing
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- API usage tracking - track usage for billing
CREATE TABLE api_usage (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    session_id UUID REFERENCES verification_sessions(id) ON DELETE SET NULL,
    
    -- API call details
    endpoint VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL, -- GET, POST, PUT, DELETE
    api_key_id UUID, -- Reference to api_keys table (no FK constraint to avoid circular dependency)
    
    -- Usage tracking
    request_timestamp TIMESTAMPTZ DEFAULT NOW(),
    response_time_ms INTEGER,
    http_status_code INTEGER,
    
    -- Billing information
    billable BOOLEAN DEFAULT TRUE,
    cost_per_call DECIMAL(10,4), -- Cost in organization's currency
    total_cost DECIMAL(10,4),
    
    -- Request/Response metadata
    request_size_bytes INTEGER,
    response_size_bytes INTEGER,
    user_agent TEXT,
    ip_address INET,
    
    -- Date dimensions for reporting
    date_created DATE NOT NULL DEFAULT CURRENT_DATE,
    hour_created INTEGER NOT NULL DEFAULT EXTRACT(HOUR FROM NOW()),
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Billing plans - subscription plans
CREATE TABLE billing_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    
    -- Plan details
    name VARCHAR(255) NOT NULL,
    description TEXT,
    plan_type VARCHAR(50) NOT NULL CHECK (plan_type IN ('free', 'basic', 'standard', 'premium', 'enterprise', 'custom')),
    
    -- Pricing
    base_price DECIMAL(10,2) DEFAULT 0,
    currency VARCHAR(3) DEFAULT 'NGN',
    billing_cycle VARCHAR(50) DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'quarterly', 'yearly', 'one_time')),
    
    -- Quotas and limits
    api_calls_included INTEGER DEFAULT 0, -- 0 means unlimited
    max_sessions_per_month INTEGER DEFAULT 1000,
    max_users INTEGER DEFAULT 5,
    max_configurations INTEGER DEFAULT 10,
    
    -- Features
    features JSONB, -- Available features for this plan
    restrictions JSONB, -- Any restrictions or limitations
    
    -- Pricing tiers
    overage_pricing JSONB, -- Pricing for usage beyond included amounts
    
    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    is_public BOOLEAN DEFAULT TRUE, -- Visible to customers
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Organization subscriptions
CREATE TABLE organization_subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID UNIQUE NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    billing_plan_id UUID NOT NULL REFERENCES billing_plans(id),
    
    -- Subscription details
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'expired', 'suspended', 'pending')),
    
    -- Billing cycle
    current_period_start DATE NOT NULL,
    current_period_end DATE NOT NULL,
    trial_end_date DATE,
    
    -- Pricing
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'NGN',
    
    -- Usage tracking for current period
    api_calls_used INTEGER DEFAULT 0,
    sessions_used INTEGER DEFAULT 0,
    
    -- Billing
    next_billing_date DATE,
    auto_renew BOOLEAN DEFAULT TRUE,
    
    -- Metadata
    subscribed_at TIMESTAMPTZ DEFAULT NOW(),
    cancelled_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Invoices
CREATE TABLE invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    subscription_id UUID REFERENCES organization_subscriptions(id),
    
    -- Invoice details
    invoice_number VARCHAR(255) UNIQUE NOT NULL,
    invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
    due_date DATE NOT NULL,
    
    -- Amounts
    subtotal DECIMAL(15,2) NOT NULL,
    tax_amount DECIMAL(15,2) DEFAULT 0,
    discount_amount DECIMAL(15,2) DEFAULT 0,
    total_amount DECIMAL(15,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'NGN',
    
    -- Status
    status VARCHAR(50) DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'paid', 'overdue', 'cancelled', 'refunded')),
    
    -- Payment tracking
    paid_amount DECIMAL(15,2) DEFAULT 0,
    paid_at TIMESTAMPTZ,
    
    -- Period covered
    period_start DATE,
    period_end DATE,
    
    -- Metadata
    notes TEXT,
    payment_terms TEXT,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Invoice line items
CREATE TABLE invoice_line_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
    
    -- Line item details
    description TEXT NOT NULL,
    quantity INTEGER DEFAULT 1,
    unit_price DECIMAL(10,4) NOT NULL,
    line_total DECIMAL(15,2) NOT NULL,
    
    -- Metadata
    item_type VARCHAR(100), -- 'api_calls', 'subscription', 'overage', etc.
    period_start DATE,
    period_end DATE,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Payment methods
CREATE TABLE payment_methods (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Payment method details
    type VARCHAR(50) NOT NULL CHECK (type IN ('card', 'bank_transfer', 'wallet', 'crypto')),
    provider VARCHAR(100), -- 'stripe', 'paystack', 'flutterwave', etc.
    
    -- Card details (if applicable)
    card_last_four VARCHAR(4),
    card_brand VARCHAR(50),
    card_exp_month INTEGER,
    card_exp_year INTEGER,
    
    -- Bank details (if applicable)
    bank_name VARCHAR(255),
    account_mask VARCHAR(50),
    
    -- Status
    is_default BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    
    -- External references
    provider_payment_method_id VARCHAR(255),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Billing alerts and notifications
CREATE TABLE billing_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    
    -- Alert details
    alert_type VARCHAR(100) NOT NULL, -- 'low_balance', 'payment_failed', 'usage_threshold', etc.
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    severity VARCHAR(50) DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'error', 'critical')),
    
    -- Status
    status VARCHAR(50) DEFAULT 'unread' CHECK (status IN ('unread', 'read', 'dismissed', 'resolved')),
    
    -- Related data
    related_entity_type VARCHAR(100), -- 'invoice', 'transaction', 'subscription'
    related_entity_id UUID,
    
    -- Notification tracking
    notified_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,
    dismissed_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX idx_wallet_transactions_organization_id ON wallet_transactions(organization_id);
CREATE INDEX idx_wallet_transactions_transaction_type ON wallet_transactions(transaction_type);
CREATE INDEX idx_wallet_transactions_status ON wallet_transactions(status);
CREATE INDEX idx_wallet_transactions_reference_number ON wallet_transactions(reference_number);
CREATE INDEX idx_wallet_transactions_created_at ON wallet_transactions(created_at);

CREATE INDEX idx_api_usage_organization_id ON api_usage(organization_id);
CREATE INDEX idx_api_usage_session_id ON api_usage(session_id);
CREATE INDEX idx_api_usage_date_created ON api_usage(date_created);
CREATE INDEX idx_api_usage_endpoint ON api_usage(endpoint);
CREATE INDEX idx_api_usage_billable ON api_usage(billable);

CREATE INDEX idx_billing_plans_plan_type ON billing_plans(plan_type);
CREATE INDEX idx_billing_plans_is_active ON billing_plans(is_active);
CREATE INDEX idx_billing_plans_is_public ON billing_plans(is_public);

CREATE INDEX idx_organization_subscriptions_organization_id ON organization_subscriptions(organization_id);
CREATE INDEX idx_organization_subscriptions_billing_plan_id ON organization_subscriptions(billing_plan_id);
CREATE INDEX idx_organization_subscriptions_status ON organization_subscriptions(status);
CREATE INDEX idx_organization_subscriptions_next_billing_date ON organization_subscriptions(next_billing_date);

CREATE INDEX idx_invoices_organization_id ON invoices(organization_id);
CREATE INDEX idx_invoices_subscription_id ON invoices(subscription_id);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_due_date ON invoices(due_date);
CREATE INDEX idx_invoices_invoice_number ON invoices(invoice_number);

CREATE INDEX idx_invoice_line_items_invoice_id ON invoice_line_items(invoice_id);

CREATE INDEX idx_payment_methods_organization_id ON payment_methods(organization_id);
CREATE INDEX idx_payment_methods_is_default ON payment_methods(is_default);
CREATE INDEX idx_payment_methods_is_active ON payment_methods(is_active);

CREATE INDEX idx_billing_alerts_organization_id ON billing_alerts(organization_id);
CREATE INDEX idx_billing_alerts_alert_type ON billing_alerts(alert_type);
CREATE INDEX idx_billing_alerts_status ON billing_alerts(status);

-- Apply update triggers
CREATE TRIGGER update_wallet_transactions_updated_at BEFORE UPDATE ON wallet_transactions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_billing_plans_updated_at BEFORE UPDATE ON billing_plans
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_organization_subscriptions_updated_at BEFORE UPDATE ON organization_subscriptions
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON invoices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_payment_methods_updated_at BEFORE UPDATE ON payment_methods
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column(); 