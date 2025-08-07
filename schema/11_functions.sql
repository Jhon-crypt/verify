-- AutoVerify Database Schema: Functions and Procedures
-- This file contains stored procedures and functions

-- Drop existing functions if they exist
DROP FUNCTION IF EXISTS calculate_verification_score(UUID) CASCADE;
DROP FUNCTION IF EXISTS update_wallet_balance(UUID, DECIMAL, VARCHAR) CASCADE;
DROP FUNCTION IF EXISTS check_api_rate_limit(UUID) CASCADE;
DROP FUNCTION IF EXISTS cleanup_expired_sessions() CASCADE;
DROP FUNCTION IF EXISTS generate_session_analytics(UUID) CASCADE;
DROP FUNCTION IF EXISTS archive_old_data(INTEGER) CASCADE;
DROP FUNCTION IF EXISTS get_organization_stats(UUID, DATE, DATE) CASCADE;
DROP FUNCTION IF EXISTS process_pending_webhooks() CASCADE;

-- Function to calculate verification score based on multiple factors
CREATE OR REPLACE FUNCTION calculate_verification_score(
    p_document_score DECIMAL(5,4) DEFAULT NULL,
    p_liveness_score DECIMAL(5,4) DEFAULT NULL,
    p_face_match_score DECIMAL(5,4) DEFAULT NULL,
    p_quality_score DECIMAL(5,4) DEFAULT NULL
) RETURNS DECIMAL(5,4) AS $$
DECLARE
    v_total_score DECIMAL(5,4) := 0;
    v_weight_sum DECIMAL(3,2) := 0;
    v_document_weight DECIMAL(3,2) := 0.4;
    v_liveness_weight DECIMAL(3,2) := 0.3;
    v_face_match_weight DECIMAL(3,2) := 0.2;
    v_quality_weight DECIMAL(3,2) := 0.1;
BEGIN
    -- Calculate weighted average of available scores
    IF p_document_score IS NOT NULL THEN
        v_total_score := v_total_score + (p_document_score * v_document_weight);
        v_weight_sum := v_weight_sum + v_document_weight;
    END IF;
    
    IF p_liveness_score IS NOT NULL THEN
        v_total_score := v_total_score + (p_liveness_score * v_liveness_weight);
        v_weight_sum := v_weight_sum + v_liveness_weight;
    END IF;
    
    IF p_face_match_score IS NOT NULL THEN
        v_total_score := v_total_score + (p_face_match_score * v_face_match_weight);
        v_weight_sum := v_weight_sum + v_face_match_weight;
    END IF;
    
    IF p_quality_score IS NOT NULL THEN
        v_total_score := v_total_score + (p_quality_score * v_quality_weight);
        v_weight_sum := v_weight_sum + v_quality_weight;
    END IF;
    
    -- Return normalized score
    IF v_weight_sum > 0 THEN
        RETURN v_total_score / v_weight_sum;
    ELSE
        RETURN NULL;
    END IF;
END;
$$ LANGUAGE plpgsql;

-- Function to update organization wallet balance
CREATE OR REPLACE FUNCTION update_wallet_balance(
    p_organization_id UUID,
    p_amount DECIMAL(15,2),
    p_transaction_type VARCHAR(50),
    p_reference_number VARCHAR(255),
    p_description TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
    v_current_balance DECIMAL(15,2);
    v_new_balance DECIMAL(15,2);
    v_transaction_id UUID;
BEGIN
    -- Get current balance with row lock
    SELECT wallet_balance INTO v_current_balance
    FROM organizations 
    WHERE id = p_organization_id
    FOR UPDATE;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Organization not found: %', p_organization_id;
    END IF;
    
    -- Calculate new balance
    IF p_transaction_type IN ('credit', 'refund') THEN
        v_new_balance := v_current_balance + p_amount;
    ELSIF p_transaction_type IN ('debit', 'adjustment') THEN
        v_new_balance := v_current_balance - p_amount;
        
        -- Check for sufficient balance
        IF v_new_balance < 0 THEN
            RAISE EXCEPTION 'Insufficient balance. Current: %, Required: %', v_current_balance, p_amount;
        END IF;
    ELSE
        RAISE EXCEPTION 'Invalid transaction type: %', p_transaction_type;
    END IF;
    
    -- Insert transaction record
    INSERT INTO wallet_transactions (
        organization_id,
        transaction_type,
        amount,
        reference_number,
        description,
        balance_before,
        balance_after,
        status
    ) VALUES (
        p_organization_id,
        p_transaction_type,
        p_amount,
        p_reference_number,
        p_description,
        v_current_balance,
        v_new_balance,
        'successful'
    ) RETURNING id INTO v_transaction_id;
    
    -- Update organization balance
    UPDATE organizations 
    SET wallet_balance = v_new_balance,
        updated_at = NOW()
    WHERE id = p_organization_id;
    
    RETURN v_transaction_id;
END;
$$ LANGUAGE plpgsql;

-- Function to check API rate limits
CREATE OR REPLACE FUNCTION check_api_rate_limit(
    p_api_key_id UUID,
    p_endpoint VARCHAR(255)
) RETURNS BOOLEAN AS $$
DECLARE
    v_rate_limits RECORD;
    v_current_limits RECORD;
    v_now TIMESTAMPTZ := NOW();
BEGIN
    -- Get API key rate limits
    SELECT rate_limit_per_minute, rate_limit_per_hour, rate_limit_per_day
    INTO v_rate_limits
    FROM api_keys
    WHERE id = p_api_key_id AND status = 'active';
    
    IF NOT FOUND THEN
        RETURN FALSE;
    END IF;
    
    -- Get or create current rate limit record
    SELECT * INTO v_current_limits
    FROM api_key_rate_limits
    WHERE api_key_id = p_api_key_id;
    
    IF NOT FOUND THEN
        INSERT INTO api_key_rate_limits (api_key_id) VALUES (p_api_key_id);
        RETURN TRUE;
    END IF;
    
    -- Reset counters if time windows have passed
    IF v_now >= v_current_limits.minute_reset_at THEN
        UPDATE api_key_rate_limits
        SET requests_this_minute = 0,
            minute_reset_at = v_now + INTERVAL '1 minute'
        WHERE api_key_id = p_api_key_id;
        v_current_limits.requests_this_minute := 0;
    END IF;
    
    IF v_now >= v_current_limits.hour_reset_at THEN
        UPDATE api_key_rate_limits
        SET requests_this_hour = 0,
            hour_reset_at = v_now + INTERVAL '1 hour'
        WHERE api_key_id = p_api_key_id;
        v_current_limits.requests_this_hour := 0;
    END IF;
    
    IF v_now >= v_current_limits.day_reset_at THEN
        UPDATE api_key_rate_limits
        SET requests_this_day = 0,
            day_reset_at = v_now + INTERVAL '1 day'
        WHERE api_key_id = p_api_key_id;
        v_current_limits.requests_this_day := 0;
    END IF;
    
    -- Check rate limits
    IF v_current_limits.requests_this_minute >= v_rate_limits.rate_limit_per_minute OR
       v_current_limits.requests_this_hour >= v_rate_limits.rate_limit_per_hour OR
       v_current_limits.requests_this_day >= v_rate_limits.rate_limit_per_day THEN
        RETURN FALSE;
    END IF;
    
    -- Increment counters
    UPDATE api_key_rate_limits
    SET requests_this_minute = requests_this_minute + 1,
        requests_this_hour = requests_this_hour + 1,
        requests_this_day = requests_this_day + 1,
        last_request_at = v_now,
        updated_at = v_now
    WHERE api_key_id = p_api_key_id;
    
    RETURN TRUE;
END;
$$ LANGUAGE plpgsql;

-- Function to clean up expired sessions
CREATE OR REPLACE FUNCTION cleanup_expired_sessions()
RETURNS INTEGER AS $$
DECLARE
    v_deleted_count INTEGER;
BEGIN
    -- Update expired sessions
    UPDATE verification_sessions
    SET status = 'expired',
        updated_at = NOW()
    WHERE status IN ('initiated', 'in_progress')
      AND expires_at < NOW();
    
    GET DIAGNOSTICS v_deleted_count = ROW_COUNT;
    
    -- Log cleanup activity
    INSERT INTO activity_logs (
        organization_id,
        actor_type,
        action,
        resource_type,
        event_type,
        title,
        description,
        metadata
    )
    SELECT DISTINCT
        organization_id,
        'system',
        'cleanup',
        'session',
        'session_expired',
        'Expired sessions cleanup',
        FORMAT('Marked %s sessions as expired', v_deleted_count),
        jsonb_build_object('expired_count', v_deleted_count)
    FROM verification_sessions
    WHERE status = 'expired'
      AND updated_at >= NOW() - INTERVAL '1 minute';
    
    RETURN v_deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Function to generate session analytics
CREATE OR REPLACE FUNCTION generate_session_analytics(
    p_session_id UUID
) RETURNS VOID AS $$
DECLARE
    v_session RECORD;
    v_duration INTEGER;
    v_processing_duration INTEGER;
BEGIN
    -- Get session details
    SELECT * INTO v_session
    FROM verification_sessions
    WHERE id = p_session_id;
    
    IF NOT FOUND THEN
        RETURN;
    END IF;
    
    -- Calculate durations
    IF v_session.completed_at IS NOT NULL THEN
        v_duration := EXTRACT(EPOCH FROM (v_session.completed_at - v_session.started_at));
    END IF;
    
    -- Insert analytics record
    INSERT INTO session_analytics (
        session_id,
        organization_id,
        date_created,
        hour_created,
        day_of_week,
        month_created,
        year_created,
        verification_method,
        document_type,
        document_country,
        final_status,
        total_duration_seconds,
        overall_score,
        had_retries,
        required_manual_review
    ) VALUES (
        p_session_id,
        v_session.organization_id,
        DATE(v_session.started_at),
        EXTRACT(HOUR FROM v_session.started_at),
        EXTRACT(DOW FROM v_session.started_at),
        EXTRACT(MONTH FROM v_session.started_at),
        EXTRACT(YEAR FROM v_session.started_at),
        v_session.verification_method,
        v_session.document_type,
        v_session.document_country,
        v_session.status,
        v_duration,
        v_session.overall_score,
        (SELECT COUNT(*) > 0 FROM session_steps WHERE session_id = p_session_id AND retry_count > 0),
        FALSE -- This would be determined by business logic
    )
    ON CONFLICT (session_id) DO UPDATE SET
        final_status = EXCLUDED.final_status,
        total_duration_seconds = EXCLUDED.total_duration_seconds,
        overall_score = EXCLUDED.overall_score;
END;
$$ LANGUAGE plpgsql;

-- Function to archive old data
CREATE OR REPLACE FUNCTION archive_old_data(
    p_retention_days INTEGER DEFAULT 365
) RETURNS TABLE(
    table_name TEXT,
    archived_count INTEGER
) AS $$
DECLARE
    v_cutoff_date DATE := CURRENT_DATE - p_retention_days;
    v_count INTEGER;
BEGIN
    -- Archive old activity logs
    DELETE FROM activity_logs WHERE created_at < v_cutoff_date;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    table_name := 'activity_logs';
    archived_count := v_count;
    RETURN NEXT;
    
    -- Archive old system logs
    DELETE FROM system_logs WHERE created_at < v_cutoff_date;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    table_name := 'system_logs';
    archived_count := v_count;
    RETURN NEXT;
    
    -- Archive old API usage logs
    DELETE FROM api_usage WHERE created_at < v_cutoff_date;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    table_name := 'api_usage';
    archived_count := v_count;
    RETURN NEXT;
    
    -- Archive old performance logs
    DELETE FROM performance_logs WHERE created_at < v_cutoff_date;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    table_name := 'performance_logs';
    archived_count := v_count;
    RETURN NEXT;
    
    -- Archive old webhook logs
    DELETE FROM webhook_logs WHERE created_at < v_cutoff_date;
    GET DIAGNOSTICS v_count = ROW_COUNT;
    table_name := 'webhook_logs';
    archived_count := v_count;
    RETURN NEXT;
END;
$$ LANGUAGE plpgsql;

-- Function to get organization statistics
CREATE OR REPLACE FUNCTION get_organization_stats(
    p_organization_id UUID,
    p_start_date DATE DEFAULT CURRENT_DATE - 30,
    p_end_date DATE DEFAULT CURRENT_DATE
) RETURNS TABLE(
    total_customers INTEGER,
    verified_customers INTEGER,
    pending_customers INTEGER,
    failed_customers INTEGER,
    total_sessions INTEGER,
    successful_sessions INTEGER,
    failed_sessions INTEGER,
    avg_verification_score DECIMAL(5,4),
    total_api_calls INTEGER,
    billable_api_calls INTEGER,
    total_cost DECIMAL(15,2)
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        (SELECT COUNT(*)::INTEGER FROM customers WHERE organization_id = p_organization_id)::INTEGER,
        (SELECT COUNT(*)::INTEGER FROM customers WHERE organization_id = p_organization_id AND status = 'verified')::INTEGER,
        (SELECT COUNT(*)::INTEGER FROM customers WHERE organization_id = p_organization_id AND status = 'pending')::INTEGER,
        (SELECT COUNT(*)::INTEGER FROM customers WHERE organization_id = p_organization_id AND status = 'failed')::INTEGER,
        (SELECT COUNT(*)::INTEGER FROM verification_sessions WHERE organization_id = p_organization_id AND DATE(started_at) BETWEEN p_start_date AND p_end_date)::INTEGER,
        (SELECT COUNT(*)::INTEGER FROM verification_sessions WHERE organization_id = p_organization_id AND status = 'passed' AND DATE(started_at) BETWEEN p_start_date AND p_end_date)::INTEGER,
        (SELECT COUNT(*)::INTEGER FROM verification_sessions WHERE organization_id = p_organization_id AND status = 'failed' AND DATE(started_at) BETWEEN p_start_date AND p_end_date)::INTEGER,
        (SELECT AVG(overall_score) FROM verification_sessions WHERE organization_id = p_organization_id AND overall_score IS NOT NULL AND DATE(started_at) BETWEEN p_start_date AND p_end_date)::DECIMAL(5,4),
        (SELECT COUNT(*)::INTEGER FROM api_usage WHERE organization_id = p_organization_id AND date_created BETWEEN p_start_date AND p_end_date)::INTEGER,
        (SELECT COUNT(*)::INTEGER FROM api_usage WHERE organization_id = p_organization_id AND billable = TRUE AND date_created BETWEEN p_start_date AND p_end_date)::INTEGER,
        (SELECT COALESCE(SUM(total_cost), 0) FROM api_usage WHERE organization_id = p_organization_id AND billable = TRUE AND date_created BETWEEN p_start_date AND p_end_date)::DECIMAL(15,2);
END;
$$ LANGUAGE plpgsql;

-- Create scheduled job functions (these would be called by a job scheduler)

-- Function to process pending webhooks
CREATE OR REPLACE FUNCTION process_pending_webhooks()
RETURNS INTEGER AS $$
DECLARE
    v_processed_count INTEGER := 0;
    webhook_record RECORD;
BEGIN
    FOR webhook_record IN
        SELECT * FROM session_webhooks
        WHERE delivery_status IN ('pending', 'retrying')
          AND (next_retry_at IS NULL OR next_retry_at <= NOW())
          AND retry_count < max_retries
        ORDER BY created_at
        LIMIT 100
    LOOP
        -- This would typically make an HTTP request to the webhook URL
        -- For now, we'll just update the status
        UPDATE session_webhooks
        SET retry_count = retry_count + 1,
            next_retry_at = CASE 
                WHEN retry_count + 1 >= max_retries THEN NULL
                ELSE NOW() + (INTERVAL '1 minute' * POWER(2, retry_count + 1))
            END,
            delivery_status = CASE
                WHEN retry_count + 1 >= max_retries THEN 'abandoned'
                ELSE 'retrying'
            END
        WHERE id = webhook_record.id;
        
        v_processed_count := v_processed_count + 1;
    END LOOP;
    
    RETURN v_processed_count;
END;
$$ LANGUAGE plpgsql; 