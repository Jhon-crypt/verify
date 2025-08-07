import { supabaseAdmin } from './supabase';

interface ActivityLogData {
  organizationId?: string;
  userId?: string;
  apiKeyId?: string;
  actorType: 'user' | 'api_key' | 'system' | 'webhook';
  actorName?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  resourceName?: string;
  eventType: string;
  eventCategory?: string;
  severity?: 'debug' | 'info' | 'warning' | 'error' | 'critical';
  title: string;
  description?: string;
  context?: Record<string, unknown>;
  changes?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  sessionId?: string;
  status?: 'started' | 'completed' | 'failed' | 'cancelled';
  errorMessage?: string;
  startedAt?: string;
  completedAt?: string;
  durationMs?: number;
}

interface SystemLogData {
  level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL';
  loggerName: string;
  message: string;
  threadName?: string;
  className?: string;
  methodName?: string;
  lineNumber?: number;
  exceptionClass?: string;
  exceptionMessage?: string;
  stackTrace?: string;
  requestId?: string;
  correlationId?: string;
  properties?: Record<string, unknown>;
}

interface SecurityLogData {
  organizationId?: string;
  eventType: string;
  eventSubtype?: string;
  severity?: 'low' | 'medium' | 'high' | 'critical';
  userId?: string;
  apiKeyId?: string;
  actorIdentifier?: string;
  ipAddress?: string;
  userAgent?: string;
  geolocation?: Record<string, unknown>;
  description: string;
  details?: Record<string, unknown>;
  riskScore?: number;
  riskFactors?: string;
  actionTaken?: string;
  responseDetails?: string;
}

interface PerformanceLogData {
  organizationId?: string;
  operationType: string;
  operationName: string;
  durationMs: number;
  cpuTimeMs?: number;
  memoryUsedMb?: number;
  requestId?: string;
  sessionId?: string;
  apiKeyId?: string;
  endpoint?: string;
  method?: string;
  statusCode?: number;
  databaseQueries?: number;
  databaseTimeMs?: number;
  externalApiCalls?: number;
  externalApiTimeMs?: number;
  metadata?: Record<string, unknown>;
}

interface ErrorLogData {
  organizationId?: string;
  errorType: string;
  errorCode?: string;
  errorMessage: string;
  component?: string;
  operation?: string;
  requestId?: string;
  sessionId?: string;
  userId?: string;
  apiKeyId?: string;
  exceptionClass?: string;
  stackTrace?: string;
  inputData?: Record<string, unknown>;
  environmentInfo?: Record<string, unknown>;
}

class Logger {
  private static getDefaultOrgId(): string {
    // Use a default org ID - in production, this should be determined from the request context
    return '00000000-0000-0000-0000-000000000001';
  }

  static async logActivity(data: ActivityLogData): Promise<void> {
    try {
      await supabaseAdmin.from('activity_logs').insert({
        organization_id: data.organizationId || this.getDefaultOrgId(),
        user_id: data.userId || null,
        api_key_id: data.apiKeyId || null,
        actor_type: data.actorType,
        actor_name: data.actorName || null,
        action: data.action,
        resource_type: data.resourceType,
        resource_id: data.resourceId || null,
        resource_name: data.resourceName || null,
        event_type: data.eventType,
        event_category: data.eventCategory || 'general',
        severity: data.severity || 'info',
        title: data.title,
        description: data.description || null,
        context: data.context || null,
        changes: data.changes || null,
        metadata: data.metadata || null,
        ip_address: data.ipAddress || null,
        user_agent: data.userAgent || null,
        request_id: data.requestId || null,
        session_id: data.sessionId || null,
        status: data.status || 'completed',
        error_message: data.errorMessage || null,
        started_at: data.startedAt || new Date().toISOString(),
        completed_at: data.completedAt || new Date().toISOString(),
        duration_ms: data.durationMs || null
      });
    } catch (error) {
      console.error('Failed to log activity:', error);
    }
  }

  static async logSystem(data: SystemLogData): Promise<void> {
    try {
      await supabaseAdmin.from('system_logs').insert({
        level: data.level,
        logger_name: data.loggerName,
        message: data.message,
        thread_name: data.threadName || null,
        class_name: data.className || null,
        method_name: data.methodName || null,
        line_number: data.lineNumber || null,
        exception_class: data.exceptionClass || null,
        exception_message: data.exceptionMessage || null,
        stack_trace: data.stackTrace || null,
        request_id: data.requestId || null,
        correlation_id: data.correlationId || null,
        properties: data.properties || null,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to log system event:', error);
    }
  }

  static async logSecurity(data: SecurityLogData): Promise<void> {
    try {
      await supabaseAdmin.from('security_events').insert({
        organization_id: data.organizationId || this.getDefaultOrgId(),
        event_type: data.eventType,
        event_subtype: data.eventSubtype || null,
        severity: data.severity || 'medium',
        user_id: data.userId || null,
        api_key_id: data.apiKeyId || null,
        actor_identifier: data.actorIdentifier || null,
        ip_address: data.ipAddress || null,
        user_agent: data.userAgent || null,
        geolocation: data.geolocation || null,
        description: data.description,
        details: data.details || null,
        risk_score: data.riskScore || null,
        risk_factors: data.riskFactors || null,
        action_taken: data.actionTaken || null,
        response_details: data.responseDetails || null
      });
    } catch (error) {
      console.error('Failed to log security event:', error);
    }
  }

  static async logPerformance(data: PerformanceLogData): Promise<void> {
    try {
      await supabaseAdmin.from('performance_logs').insert({
        organization_id: data.organizationId || this.getDefaultOrgId(),
        operation_type: data.operationType,
        operation_name: data.operationName,
        duration_ms: data.durationMs,
        cpu_time_ms: data.cpuTimeMs || null,
        memory_used_mb: data.memoryUsedMb || null,
        request_id: data.requestId || null,
        session_id: data.sessionId || null,
        api_key_id: data.apiKeyId || null,
        endpoint: data.endpoint || null,
        method: data.method || null,
        status_code: data.statusCode || null,
        database_queries: data.databaseQueries || 0,
        database_time_ms: data.databaseTimeMs || 0,
        external_api_calls: data.externalApiCalls || 0,
        external_api_time_ms: data.externalApiTimeMs || 0,
        metadata: data.metadata || null
      });
    } catch (error) {
      console.error('Failed to log performance event:', error);
    }
  }

  static async logError(data: ErrorLogData): Promise<void> {
    try {
      await supabaseAdmin.from('error_logs').insert({
        organization_id: data.organizationId || this.getDefaultOrgId(),
        error_type: data.errorType,
        error_code: data.errorCode || null,
        error_message: data.errorMessage,
        component: data.component || null,
        operation: data.operation || null,
        request_id: data.requestId || null,
        session_id: data.sessionId || null,
        user_id: data.userId || null,
        api_key_id: data.apiKeyId || null,
        exception_class: data.exceptionClass || null,
        stack_trace: data.stackTrace || null,
        input_data: data.inputData || null,
        environment_info: data.environmentInfo || null
      });
    } catch (error) {
      console.error('Failed to log error:', error);
    }
  }

  // Helper method to extract request info
  static getRequestInfo(request: Request) {
    return {
      ipAddress: request.headers.get('x-forwarded-for') || 
                 request.headers.get('x-real-ip') || 
                 '127.0.0.1',
      userAgent: request.headers.get('user-agent') || 'Unknown',
      requestId: request.headers.get('x-request-id') || 
                 `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
  }

  // Helper method to log API endpoint access
  static async logApiAccess(
    request: Request,
    endpoint: string,
    method: string,
    statusCode: number,
    durationMs?: number,
    organizationId?: string,
    userId?: string,
    error?: string
  ) {
    const requestInfo = this.getRequestInfo(request);
    
    // Log as activity
    await this.logActivity({
      organizationId,
      userId,
      actorType: userId ? 'user' : 'system',
      actorName: userId ? 'User' : 'System',
      action: method.toLowerCase(),
      resourceType: 'api_endpoint',
      eventType: 'api_access',
      eventCategory: 'api',
      severity: statusCode >= 400 ? 'error' : 'info',
      title: `${method} ${endpoint}`,
      description: error || `API endpoint accessed successfully`,
      context: {
        endpoint,
        method,
        statusCode,
        durationMs
      },
      ipAddress: requestInfo.ipAddress,
      userAgent: requestInfo.userAgent,
      requestId: requestInfo.requestId,
      status: statusCode >= 400 ? 'failed' : 'completed',
      errorMessage: error,
      durationMs
    });

    // Log as performance if successful
    if (statusCode < 400 && durationMs) {
      await this.logPerformance({
        organizationId,
        operationType: 'api_request',
        operationName: `${method} ${endpoint}`,
        durationMs,
        requestId: requestInfo.requestId,
        endpoint,
        method,
        statusCode
      });
    }

    // Log as error if failed
    if (statusCode >= 400 && error) {
      await this.logError({
        organizationId,
        errorType: 'api_error',
        errorCode: statusCode.toString(),
        errorMessage: error,
        component: 'api',
        operation: `${method} ${endpoint}`,
        requestId: requestInfo.requestId
      });
    }
  }
}

export default Logger; 