-- Customer Verification Activity Logs
-- Simple table to track customer verification activities

CREATE TABLE IF NOT EXISTS customer_verification_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    action VARCHAR(100) NOT NULL,
    user_email VARCHAR(255) NOT NULL,
    customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
    session_id UUID,
    message TEXT NOT NULL,
    details TEXT,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for faster queries
CREATE INDEX IF NOT EXISTS idx_customer_verification_logs_timestamp ON customer_verification_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_customer_verification_logs_user_email ON customer_verification_logs(user_email);
CREATE INDEX IF NOT EXISTS idx_customer_verification_logs_action ON customer_verification_logs(action); 