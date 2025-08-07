-- AutoVerify Database Schema: Additional Indexes
-- This file contains additional indexes for performance optimization

-- Composite indexes for common query patterns

-- Organizations and users
CREATE INDEX idx_users_org_status ON users(organization_id, status);
CREATE INDEX idx_users_org_role ON users(organization_id, role);
CREATE INDEX idx_users_email_status ON users(email, status);

-- Customers
CREATE INDEX idx_customers_org_status ON customers(organization_id, status);
CREATE INDEX idx_customers_org_verification_level ON customers(organization_id, verification_level);
CREATE INDEX idx_customers_status_created ON customers(status, created_at);
CREATE INDEX idx_customers_org_created ON customers(organization_id, created_at DESC);

-- Verification sessions
CREATE INDEX idx_sessions_org_status ON verification_sessions(organization_id, status);
CREATE INDEX idx_sessions_customer_status ON verification_sessions(customer_id, status);
CREATE INDEX idx_sessions_org_started ON verification_sessions(organization_id, started_at DESC);
CREATE INDEX idx_sessions_status_started ON verification_sessions(status, started_at DESC);
CREATE INDEX idx_sessions_expires_status ON verification_sessions(expires_at, status) WHERE status IN ('initiated', 'in_progress');

-- Documents
CREATE INDEX idx_documents_customer_status ON customer_documents(customer_id, status);
CREATE INDEX idx_documents_session_type ON customer_documents(session_id, document_type);
CREATE INDEX idx_documents_org_created ON customer_documents(customer_id, created_at DESC);
CREATE INDEX idx_documents_status_processed ON customer_documents(status, processed_at DESC);

-- Liveness checks
CREATE INDEX idx_liveness_session_status ON liveness_checks(session_id, status);
CREATE INDEX idx_liveness_customer_type ON liveness_checks(customer_id, check_type);
CREATE INDEX idx_liveness_status_started ON liveness_checks(status, started_at DESC);

-- Face matches
CREATE INDEX idx_face_matches_session_status ON face_matches(session_id, status);
CREATE INDEX idx_face_matches_doc_liveness ON face_matches(document_id, liveness_check_id);

-- Billing and transactions
CREATE INDEX idx_transactions_org_type ON wallet_transactions(organization_id, transaction_type);
CREATE INDEX idx_transactions_org_created ON wallet_transactions(organization_id, created_at DESC);
CREATE INDEX idx_transactions_status_created ON wallet_transactions(status, created_at DESC);
CREATE INDEX idx_transactions_ref_status ON wallet_transactions(reference_number, status);

-- API usage
CREATE INDEX idx_api_usage_org_date ON api_usage(organization_id, date_created);
CREATE INDEX idx_api_usage_org_billable ON api_usage(organization_id, billable);
CREATE INDEX idx_api_usage_key_date ON api_usage(api_key_id, date_created);
CREATE INDEX idx_api_usage_endpoint_date ON api_usage(endpoint, date_created);

-- API keys
CREATE INDEX idx_api_keys_org_status ON api_keys(organization_id, status);
CREATE INDEX idx_api_keys_status_expires ON api_keys(status, expires_at);

-- Configurations
CREATE INDEX idx_configs_org_status ON verification_configurations(organization_id, status);
CREATE INDEX idx_configs_org_default ON verification_configurations(organization_id, is_default);

-- Activity logs
CREATE INDEX idx_activity_org_created ON activity_logs(organization_id, created_at DESC);
CREATE INDEX idx_activity_user_created ON activity_logs(user_id, created_at DESC);
CREATE INDEX idx_activity_resource_action ON activity_logs(resource_type, action);
CREATE INDEX idx_activity_event_created ON activity_logs(event_type, created_at DESC);

-- Security events
CREATE INDEX idx_security_org_severity ON security_events(organization_id, severity);
CREATE INDEX idx_security_type_created ON security_events(event_type, created_at DESC);
CREATE INDEX idx_security_user_created ON security_events(user_id, created_at DESC);

-- Performance logs
CREATE INDEX idx_performance_org_date ON performance_logs(organization_id, date_created);
CREATE INDEX idx_performance_type_duration ON performance_logs(operation_type, duration_ms DESC);

-- Partial indexes for specific use cases

-- Active sessions only
CREATE INDEX idx_sessions_active_expires ON verification_sessions(expires_at) 
WHERE status IN ('initiated', 'in_progress');

-- Failed transactions for retry
CREATE INDEX idx_transactions_failed_created ON wallet_transactions(created_at) 
WHERE status = 'failed';

-- Pending webhooks for retry
CREATE INDEX idx_webhooks_retry ON session_webhooks(next_retry_at) 
WHERE delivery_status IN ('pending', 'retrying');

-- Unresolved errors
CREATE INDEX idx_errors_unresolved ON error_logs(created_at DESC) 
WHERE resolved = FALSE;

-- Active API keys with expiration
CREATE INDEX idx_api_keys_active_expires ON api_keys(expires_at) 
WHERE status = 'active' AND expires_at IS NOT NULL;

-- Billable API usage
CREATE INDEX idx_api_usage_billable_date ON api_usage(organization_id, date_created, total_cost) 
WHERE billable = TRUE;

-- Text search indexes (using GIN for JSONB)
CREATE INDEX idx_customers_metadata_gin ON customers USING GIN (metadata);
CREATE INDEX idx_sessions_result_data_gin ON verification_sessions USING GIN (result_data);
CREATE INDEX idx_documents_extracted_data_gin ON customer_documents USING GIN (extracted_data);
CREATE INDEX idx_liveness_face_landmarks_gin ON liveness_checks USING GIN (face_landmarks);
CREATE INDEX idx_activity_context_gin ON activity_logs USING GIN (context);
CREATE INDEX idx_activity_changes_gin ON activity_logs USING GIN (changes);

-- Covering indexes for common queries

-- Customer list with basic info
CREATE INDEX idx_customers_list_covering ON customers(organization_id, status, created_at DESC) 
INCLUDE (full_name, email, verification_level);

-- Session list with details
CREATE INDEX idx_sessions_list_covering ON verification_sessions(organization_id, started_at DESC) 
INCLUDE (customer_id, status, verification_method, overall_score);

-- Transaction history
CREATE INDEX idx_transactions_history_covering ON wallet_transactions(organization_id, created_at DESC) 
INCLUDE (transaction_type, amount, status, reference_number);

-- API usage summary
CREATE INDEX idx_api_usage_summary_covering ON api_usage(organization_id, date_created) 
INCLUDE (endpoint, billable, total_cost);

-- Unique constraints for business rules
CREATE UNIQUE INDEX idx_customers_org_external_id ON customers(organization_id, external_id) 
WHERE external_id IS NOT NULL;

CREATE UNIQUE INDEX idx_sessions_token ON verification_sessions(session_token);

CREATE UNIQUE INDEX idx_api_keys_org_name ON api_keys(organization_id, name) 
WHERE status != 'revoked';

CREATE UNIQUE INDEX idx_configs_org_default ON verification_configurations(organization_id) 
WHERE is_default = TRUE;

-- Functional indexes
CREATE INDEX idx_customers_email_lower ON customers(LOWER(email)) 
WHERE email IS NOT NULL;

CREATE INDEX idx_users_email_lower ON users(LOWER(email));

-- Date-based partitioning support indexes
CREATE INDEX idx_activity_logs_date_partition ON activity_logs(DATE(created_at), organization_id);
CREATE INDEX idx_api_usage_date_partition ON api_usage(date_created, organization_id);
CREATE INDEX idx_performance_logs_date_partition ON performance_logs(date_created, organization_id);

-- Cleanup and maintenance indexes
CREATE INDEX idx_sessions_cleanup ON verification_sessions(expires_at) 
WHERE status IN ('expired', 'cancelled');

CREATE INDEX idx_tokens_cleanup ON password_reset_tokens(expires_at) 
WHERE used_at IS NULL;

CREATE INDEX idx_email_tokens_cleanup ON email_verification_tokens(expires_at) 
WHERE verified_at IS NULL;

CREATE INDEX idx_user_sessions_cleanup ON user_sessions(expires_at);

-- Statistics and reporting indexes
CREATE INDEX idx_sessions_analytics ON session_analytics(organization_id, date_created, final_status);
CREATE INDEX idx_config_analytics ON configuration_analytics(configuration_id, date_used);

-- Comments for index maintenance
COMMENT ON INDEX idx_customers_list_covering IS 'Covering index for customer list queries with basic information';
COMMENT ON INDEX idx_sessions_list_covering IS 'Covering index for session list queries with details';
COMMENT ON INDEX idx_api_usage_billable_date IS 'Partial index for billable API usage queries';
COMMENT ON INDEX idx_sessions_active_expires IS 'Partial index for active sessions expiration cleanup'; 