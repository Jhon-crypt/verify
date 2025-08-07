import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import Logger from '@/lib/logger';
import { getUserFromRequest, createUnauthorizedResponse } from '@/lib/auth-utils';

// Interface for log objects with common properties
interface LogEntry {
  id: string;
  created_at: string;
  timestamp?: string;
  user_id?: string;
  [key: string]: unknown;
}

// GET /api/logs - Get logs with filtering and pagination
export async function GET(request: NextRequest) {
  const startTime = Date.now();
  let statusCode = 200;
  let error: string | undefined;
  let organizationId: string | undefined;

  try {
    // Get authenticated user
    const user = await getUserFromRequest(request);
    if (!user) {
      return createUnauthorizedResponse('Authentication required to access logs');
    }

    organizationId = user.organizationId;
    
    const url = new URL(request.url);
    
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const limit = parseInt(url.searchParams.get('limit') || '50', 10);
    const logType = url.searchParams.get('type') || 'verification'; // Default to verification logs
    const search = url.searchParams.get('search') || '';
    const severity = url.searchParams.get('severity') || '';
    const category = url.searchParams.get('category') || '';
    const userId = url.searchParams.get('user_id') || '';
    const startDate = url.searchParams.get('start_date') || '';
    const endDate = url.searchParams.get('end_date') || '';
    const resourceType = url.searchParams.get('resource_type') || '';
    const action = url.searchParams.get('action') || '';

    // Log the logs request
    await Logger.logActivity({
      organizationId,
      userId: user.userId,
      actorType: 'user',
      action: 'read',
      resourceType: 'logs',
      eventType: 'logs_requested',
      eventCategory: 'analytics',
      severity: 'info',
      title: 'Activity Logs Requested',
      description: `Merchant requesting activity logs (type: ${logType}, page: ${page})`,
      context: {
        logType,
        page,
        limit,
        organizationId,
        filters: { search, severity, category, userId, startDate, endDate, resourceType, action }
      },
      ...Logger.getRequestInfo(request)
    });

    const offset = (page - 1) * limit;

    let allLogs: LogEntry[] = [];
    let totalCount = 0;

    if (logType === 'all') {
      // For merchants, focus on verification-relevant log types only
      const logTypes = ['activity', 'security', 'error'];
      const promises = logTypes.map(async (type) => {
        const { logs, count } = await fetchLogsByType(type, { 
          organizationId: organizationId!, 
          search, 
          severity, 
          userId, 
          startDate, 
          endDate, 
          resourceType, 
          action, 
          category,
          isVerificationFocused: true 
        });
        return { type, logs, count };
      });

      const results = await Promise.all(promises);
      
      // Combine all logs
      results.forEach(result => {
        allLogs.push(...result.logs.map(log => ({ ...log, type: result.type })));
        totalCount += result.count;
      });

      // Sort by timestamp (most recent first)
      allLogs.sort((a, b) => {
        const aTime = new Date(a.timestamp || a.created_at).getTime();
        const bTime = new Date(b.timestamp || b.created_at).getTime();
        return bTime - aTime;
      });

      // Apply pagination to combined results
      allLogs = allLogs.slice(offset, offset + limit);
    } else if (logType === 'verification') {
      // Default view: customer verification activity logs
      const { data: verificationLogs, error: verificationError } = await supabaseAdmin
        .from('customer_verification_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (verificationError) {
        console.error('Error fetching verification logs:', verificationError);
        // Fall back to regular activity logs if verification logs fail
        const { logs, count } = await fetchLogsByType('activity', { 
          organizationId: organizationId!, 
          search, 
          severity, 
          userId, 
          startDate, 
          endDate, 
          resourceType: resourceType || 'verification_session,customer', 
          action, 
          category: category || 'verification,customer_management',
          isVerificationFocused: true 
        }, { offset, limit });
        allLogs = logs;
        totalCount = count;
      } else {
        // Transform verification logs to match the expected format
        allLogs = verificationLogs?.map(log => ({
          ...log,
          type: 'verification',
          actor: log.user_email,
          actorEmail: log.user_email,
          level: 'info',
          timestamp: log.created_at
        })) || [];
        
        // Get total count
        const { count } = await supabaseAdmin
          .from('customer_verification_logs')
          .select('*', { count: 'exact', head: true });
        totalCount = count || 0;
      }
    } else {
      // Fetch single log type with organization filtering
      const { logs, count } = await fetchLogsByType(logType, { 
        organizationId: organizationId!, 
        search, 
        severity, 
        userId, 
        startDate, 
        endDate, 
        resourceType, 
        action, 
        category,
        isVerificationFocused: logType === 'activity' 
      }, { offset, limit });
      allLogs = logs;
      totalCount = count;
    }

    // Get user information for logs that have user_ids
    const usersMap = new Map();
    if (allLogs && allLogs.length > 0) {
      const userIds = allLogs
        .map(log => log.user_id)
        .filter(id => id != null);
      
      if (userIds.length > 0) {
        const { data: users } = await supabaseAdmin
          .from('users')
          .select('id, full_name, email')
          .in('id', userIds);
        
        if (users) {
          users.forEach(user => {
            usersMap.set(user.id, user);
          });
        }
      }
    }

    // Transform logs for consistent response format
    const transformedLogs = allLogs?.map(log => {
      const baseLog = {
        ...log,
        timestamp: log.created_at || log.timestamp,
      };

      // Add computed fields based on log type
      switch (log.type || logType) {
        case 'activity':
          const activityUser = usersMap.get(log.user_id);
          return {
            ...baseLog,
            actor: activityUser?.full_name || log.actor_name || 'Unknown',
            actorEmail: activityUser?.email || null,
            level: log.severity || 'info',
            message: log.title,
            details: log.description
          };
        case 'system':
          return {
            ...baseLog,
            level: (log.level as string)?.toLowerCase() || 'info',
            message: log.message,
            details: log.exception_message || log.message
          };
        case 'security':
          const securityUser = usersMap.get(log.user_id);
          return {
            ...baseLog,
            actor: securityUser?.full_name || log.actor_identifier || 'Unknown',
            actorEmail: securityUser?.email || null,
            level: log.severity || 'medium',
            message: log.description,
            details: log.description
          };
        case 'performance':
          const durationMs = typeof log.duration_ms === 'number' ? log.duration_ms : 0;
          return {
            ...baseLog,
            level: durationMs > 5000 ? 'warning' : 'info',
            message: `${log.operation_name} - ${durationMs}ms`,
            details: `${log.method} ${log.endpoint} - ${durationMs}ms`
          };
        case 'error':
          const errorUser = usersMap.get(log.user_id);
          return {
            ...baseLog,
            actor: errorUser?.full_name || 'System',
            actorEmail: errorUser?.email || null,
            level: 'error',
            message: log.error_message,
            details: log.stack_trace || log.error_message
          };
        case 'webhook':
          const statusCode = typeof log.response_status_code === 'number' ? log.response_status_code : 0;
          return {
            ...baseLog,
            level: statusCode >= 400 ? 'error' : 'info',
            message: `${log.event_type} to ${log.webhook_url}`,
            details: `Status: ${statusCode}, Response time: ${log.response_time_ms}ms`
          };
        default:
          return baseLog;
      }
    }) || [];

    const totalPages = Math.ceil(totalCount / limit);
    const durationMs = Date.now() - startTime;

    // Log successful API completion
    await Logger.logApiAccess(
      request,
      '/api/logs',
      'GET',
      statusCode,
      durationMs,
      organizationId
    );

    return NextResponse.json({
      success: true,
      logs: transformedLogs,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1
      },
      filters: {
        organization_id: organizationId,
        type: logType,
        search,
        severity,
        category,
        userId,
        startDate,
        endDate,
        resourceType,
        action
      }
    });

  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('Error in logs API:', err);

    await Logger.logError({
      organizationId,
      errorType: 'logs_api_error',
      errorMessage: error,
      component: 'logs',
      operation: 'fetch_logs',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      '/api/logs',
      'GET',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Helper function to fetch logs by type
async function fetchLogsByType(
  logType: string, 
  filters: {
    organizationId: string;
    search: string;
    severity: string;
    userId: string;
    startDate: string;
    endDate: string;
    resourceType: string;
    action: string;
    category: string;
    isVerificationFocused?: boolean;
  },
  pagination?: { offset: number; limit: number }
): Promise<{ logs: LogEntry[]; count: number }> {
  const { organizationId, search, severity, userId, startDate, endDate, resourceType, action, category, isVerificationFocused } = filters;
  
  let query;
  let countQuery;

  // Build queries based on log type
  switch (logType) {
    case 'activity':
      query = supabaseAdmin
        .from('activity_logs')
        .select(`
          id,
          organization_id,
          actor_type,
          actor_name,
          action,
          resource_type,
          resource_id,
          resource_name,
          event_type,
          event_category,
          severity,
          title,
          description,
          ip_address,
          user_agent,
          status,
          error_message,
          started_at,
          completed_at,
          duration_ms,
          created_at,
          user_id
        `)
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      countQuery = supabaseAdmin
        .from('activity_logs')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', organizationId);

      // If verification focused, filter to relevant resource types and categories
      if (isVerificationFocused) {
        const verificationResourceTypes = ['verification_session', 'customer', 'verification_configuration', 'verification_step', 'customer_verification', 'dashboard_stats', 'billing', 'api_key', 'api_endpoint', 'logs'];
        const verificationCategories = ['verification', 'customer_management', 'authentication'];
        
        query = query.or(`resource_type.in.(${verificationResourceTypes.join(',')}),event_category.in.(${verificationCategories.join(',')})`);
        countQuery = countQuery.or(`resource_type.in.(${verificationResourceTypes.join(',')}),event_category.in.(${verificationCategories.join(',')})`);
      }
      break;

    case 'system':
      query = supabaseAdmin
        .from('system_logs')
        .select(`
          id,
          level,
          logger_name,
          message,
          thread_name,
          class_name,
          method_name,
          line_number,
          exception_class,
          exception_message,
          stack_trace,
          request_id,
          correlation_id,
          properties,
          timestamp,
          created_at
        `)
        .order('timestamp', { ascending: false });

      countQuery = supabaseAdmin
        .from('system_logs')
        .select('*', { count: 'exact', head: true });
      break;

    case 'security':
      query = supabaseAdmin
        .from('security_events')
        .select(`
          id,
          organization_id,
          event_type,
          event_subtype,
          severity,
          actor_identifier,
          ip_address,
          user_agent,
          geolocation,
          description,
          details,
          risk_score,
          risk_factors,
          action_taken,
          response_details,
          investigated,
          investigation_notes,
          false_positive,
          created_at,
          user_id
        `)
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      countQuery = supabaseAdmin
        .from('security_events')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', organizationId);
      break;

    case 'performance':
      query = supabaseAdmin
        .from('performance_logs')
        .select(`
          id,
          organization_id,
          operation_type,
          operation_name,
          duration_ms,
          cpu_time_ms,
          memory_used_mb,
          request_id,
          session_id,
          endpoint,
          method,
          status_code,
          database_queries,
          database_time_ms,
          external_api_calls,
          external_api_time_ms,
          metadata,
          created_at
        `)
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      countQuery = supabaseAdmin
        .from('performance_logs')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', organizationId);
      break;

    case 'error':
      query = supabaseAdmin
        .from('error_logs')
        .select(`
          id,
          organization_id,
          error_type,
          error_code,
          error_message,
          component,
          operation,
          request_id,
          session_id,
          exception_class,
          stack_trace,
          input_data,
          environment_info,
          resolved,
          resolution_notes,
          resolved_at,
          created_at,
          user_id,
          resolved_by_user_id
        `)
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      countQuery = supabaseAdmin
        .from('error_logs')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', organizationId);
      break;

    case 'webhook':
      query = supabaseAdmin
        .from('webhook_logs')
        .select(`
          id,
          organization_id,
          webhook_url,
          event_type,
          event_id,
          attempt_number,
          max_attempts,
          request_headers,
          request_payload,
          request_timestamp,
          response_status_code,
          response_headers,
          response_body,
          response_time_ms,
          delivery_status,
          error_message,
          next_retry_at,
          created_at
        `)
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false });

      countQuery = supabaseAdmin
        .from('webhook_logs')
        .select('*', { count: 'exact', head: true })
        .eq('organization_id', organizationId);
      break;

    default:
      throw new Error('Invalid log type');
  }

  // Apply filters based on log type
  if (search) {
    switch (logType) {
      case 'activity':
        query = query.or(`title.ilike.%${search}%,description.ilike.%${search}%,actor_name.ilike.%${search}%,resource_name.ilike.%${search}%`);
        countQuery = countQuery.or(`title.ilike.%${search}%,description.ilike.%${search}%,actor_name.ilike.%${search}%,resource_name.ilike.%${search}%`);
        break;
      case 'system':
        query = query.or(`message.ilike.%${search}%,logger_name.ilike.%${search}%,exception_message.ilike.%${search}%`);
        countQuery = countQuery.or(`message.ilike.%${search}%,logger_name.ilike.%${search}%,exception_message.ilike.%${search}%`);
        break;
      case 'security':
        query = query.or(`description.ilike.%${search}%,actor_identifier.ilike.%${search}%,event_type.ilike.%${search}%`);
        countQuery = countQuery.or(`description.ilike.%${search}%,actor_identifier.ilike.%${search}%,event_type.ilike.%${search}%`);
        break;
      case 'performance':
        query = query.or(`operation_name.ilike.%${search}%,endpoint.ilike.%${search}%`);
        countQuery = countQuery.or(`operation_name.ilike.%${search}%,endpoint.ilike.%${search}%`);
        break;
      case 'error':
        query = query.or(`error_message.ilike.%${search}%,component.ilike.%${search}%,operation.ilike.%${search}%`);
        countQuery = countQuery.or(`error_message.ilike.%${search}%,component.ilike.%${search}%,operation.ilike.%${search}%`);
        break;
      case 'webhook':
        query = query.or(`webhook_url.ilike.%${search}%,event_type.ilike.%${search}%`);
        countQuery = countQuery.or(`webhook_url.ilike.%${search}%,event_type.ilike.%${search}%`);
        break;
    }
  }

  // Apply specific filters
  if (severity) {
    if (logType === 'activity') {
      query = query.eq('severity', severity);
      countQuery = countQuery.eq('severity', severity);
    } else if (logType === 'system') {
      query = query.eq('level', severity.toUpperCase());
      countQuery = countQuery.eq('level', severity.toUpperCase());
    } else if (logType === 'security') {
      query = query.eq('severity', severity);
      countQuery = countQuery.eq('severity', severity);
    }
  }

  if (category && logType === 'activity') {
    if (category.includes(',')) {
      // Multiple categories
      const categories = category.split(',');
      query = query.in('event_category', categories);
      countQuery = countQuery.in('event_category', categories);
    } else {
      query = query.eq('event_category', category);
      countQuery = countQuery.eq('event_category', category);
    }
  }

  if (userId) {
    if (logType === 'activity' || logType === 'security' || logType === 'error') {
      query = query.eq('user_id', userId);
      countQuery = countQuery.eq('user_id', userId);
    }
  }

  if (resourceType && logType === 'activity') {
    if (resourceType.includes(',')) {
      // Multiple resource types
      const resourceTypes = resourceType.split(',');
      query = query.in('resource_type', resourceTypes);
      countQuery = countQuery.in('resource_type', resourceTypes);
    } else {
      query = query.eq('resource_type', resourceType);
      countQuery = countQuery.eq('resource_type', resourceType);
    }
  }

  if (action && logType === 'activity') {
    query = query.eq('action', action);
    countQuery = countQuery.eq('action', action);
  }

  // Date range filtering
  if (startDate) {
    const startDateTime = new Date(startDate).toISOString();
    query = query.gte('created_at', startDateTime);
    countQuery = countQuery.gte('created_at', startDateTime);
  }

  if (endDate) {
    const endDateTime = new Date(endDate + 'T23:59:59.999Z').toISOString();
    query = query.lte('created_at', endDateTime);
    countQuery = countQuery.lte('created_at', endDateTime);
  }

  // Apply pagination if provided
  if (pagination) {
    query = query.range(pagination.offset, pagination.offset + pagination.limit - 1);
  }

  // Execute queries
  const [{ data: logs, error: logsError }, { count, error: countError }] = await Promise.all([
    query,
    countQuery
  ]);

  if (logsError || countError) {
    console.error(`Error fetching ${logType} logs:`, logsError || countError);
    throw new Error(`Failed to fetch ${logType} logs`);
  }

  return { logs: logs || [], count: count || 0 };
} 