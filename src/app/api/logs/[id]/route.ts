import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/logs/[id] - Get detailed log information
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const url = new URL(request.url);
    const logType = url.searchParams.get('type') || 'activity';

    let query;
    let tableName;

    // Determine which table to query based on log type
    switch (logType) {
      case 'activity':
        tableName = 'activity_logs';
        query = supabaseAdmin
          .from('activity_logs')
          .select('*')
          .eq('id', id)
          .single();
        break;

      case 'system':
        tableName = 'system_logs';
        query = supabaseAdmin
          .from('system_logs')
          .select('*')
          .eq('id', id)
          .single();
        break;

      case 'security':
        tableName = 'security_events';
        query = supabaseAdmin
          .from('security_events')
          .select('*')
          .eq('id', id)
          .single();
        break;

      case 'performance':
        tableName = 'performance_logs';
        query = supabaseAdmin
          .from('performance_logs')
          .select('*')
          .eq('id', id)
          .single();
        break;

      case 'error':
        tableName = 'error_logs';
        query = supabaseAdmin
          .from('error_logs')
          .select('*')
          .eq('id', id)
          .single();
        break;

      case 'webhook':
        tableName = 'webhook_logs';
        query = supabaseAdmin
          .from('webhook_logs')
          .select('*')
          .eq('id', id)
          .single();
        break;

      default:
        return NextResponse.json(
          { success: false, message: 'Invalid log type' },
          { status: 400 }
        );
    }

    const { data: log, error } = await query;

    if (error) {
      console.error(`Error fetching ${tableName} log:`, error);
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { success: false, message: 'Log entry not found' },
          { status: 404 }
        );
      }
      return NextResponse.json(
        { success: false, message: 'Failed to fetch log details' },
        { status: 500 }
      );
    }

    // Get user information if the log has a user_id
    let user = null;
    let resolvedByUser = null;
    if (log.user_id) {
      const { data: userData } = await supabaseAdmin
        .from('users')
        .select('full_name, email, avatar_url')
        .eq('id', log.user_id)
        .single();
      user = userData;
    }

    // Get resolved by user for error logs
    if (logType === 'error' && log.resolved_by_user_id) {
      const { data: resolvedByUserData } = await supabaseAdmin
        .from('users')
        .select('full_name, email')
        .eq('id', log.resolved_by_user_id)
        .single();
      resolvedByUser = resolvedByUserData;
    }

    // Transform the log data based on type
    let transformedLog = {
      ...log,
      type: logType,
      timestamp: log.created_at || log.timestamp
    };

    // Add type-specific computed fields
    switch (logType) {
      case 'activity':
        transformedLog = {
          ...transformedLog,
          actor: user?.full_name || log.actor_name || 'Unknown',
          actorEmail: user?.email || null,
          actorAvatar: user?.avatar_url || null,
          level: log.severity || 'info',
          message: log.title,
          details: log.description
        };
        break;

      case 'system':
        transformedLog = {
          ...transformedLog,
          level: log.level?.toLowerCase() || 'info',
          message: log.message,
          details: log.exception_message || log.message,
          hasException: !!(log.exception_class || log.stack_trace)
        };
        break;

      case 'security':
        transformedLog = {
          ...transformedLog,
          actor: user?.full_name || log.actor_identifier || 'Unknown',
          actorEmail: user?.email || null,
          actorAvatar: user?.avatar_url || null,
          level: log.severity || 'medium',
          message: log.description,
          details: log.description,
          isHighRisk: (log.risk_score || 0) > 0.7,
          requiresInvestigation: !log.investigated && log.severity === 'high'
        };
        break;

      case 'performance':
        transformedLog = {
          ...transformedLog,
          level: log.duration_ms > 5000 ? 'warning' : 'info',
          message: `${log.operation_name} - ${log.duration_ms}ms`,
          details: `${log.method} ${log.endpoint} - ${log.duration_ms}ms`,
          isSlowRequest: log.duration_ms > 5000,
          hasHighDbUsage: (log.database_time_ms || 0) > 1000
        };
        break;

      case 'error':
        transformedLog = {
          ...transformedLog,
          actor: user?.full_name || 'System',
          actorEmail: user?.email || null,
          actorAvatar: user?.avatar_url || null,
          resolvedBy: resolvedByUser?.full_name || null,
          resolvedByEmail: resolvedByUser?.email || null,
          level: 'error',
          message: log.error_message,
          details: log.stack_trace || log.error_message,
          hasStackTrace: !!log.stack_trace,
          isResolved: log.resolved
        };
        break;

      case 'webhook':
        transformedLog = {
          ...transformedLog,
          level: log.response_status_code >= 400 ? 'error' : 'info',
          message: `${log.event_type} to ${log.webhook_url}`,
          details: `Status: ${log.response_status_code}, Response time: ${log.response_time_ms}ms`,
          isRetrying: log.delivery_status === 'retrying',
          hasMaxRetries: log.attempt_number >= log.max_attempts,
          isSuccessful: log.delivery_status === 'delivered' && log.response_status_code < 400
        };
        break;
    }

    return NextResponse.json({
      success: true,
      log: transformedLog
    });

  } catch (error) {
    console.error('Error in log details API:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
} 