import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import Logger from '@/lib/logger'
import { getUserFromRequest, createUnauthorizedResponse } from '@/lib/auth-utils'

interface RouteParams {
  params: Promise<{
    id: string
  }>
}

// GET - Fetch sessions for a specific configuration
export async function GET(request: NextRequest, { params }: RouteParams) {
  const startTime = Date.now();
  let statusCode = 200;
  let error: string | undefined;
  let organizationId: string | undefined;
  let configurationId: string | undefined;

  try {
    const { id } = await params;
    configurationId = id;
    
    // Get authenticated user
    const user = getUserFromRequest(request);
    
    if (!user) {
      return createUnauthorizedResponse('Authentication required to access configuration sessions');
    }

    organizationId = user.organizationId;

    // Log configuration sessions fetch request
    await Logger.logActivity({
      organizationId,
      actorType: 'user',
      action: 'read',
      resourceType: 'verification_session',
      eventType: 'configuration_sessions_requested',
      eventCategory: 'configuration_management',
      severity: 'info',
      title: 'Configuration Sessions Requested',
      description: `Fetching sessions for configuration ${configurationId}`,
      context: { configurationId },
      ...Logger.getRequestInfo(request)
    });

    // Get session count first
    const { count, error: countError } = await supabaseAdmin
      .from('verification_sessions')
      .select('id', { count: 'exact', head: true })
      .eq('configuration_id', configurationId)
      .eq('organization_id', organizationId);

    if (countError) {
      console.error('Error counting sessions:', countError);
      statusCode = 500;
      error = 'Failed to count sessions';

      await Logger.logError({
        organizationId,
        errorType: 'session_count_error',
        errorMessage: error,
        component: 'configurations',
        operation: 'fetch_configuration_sessions',
        exceptionClass: 'DatabaseError',
        stackTrace: countError.message,
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({ error }, { status: statusCode });
    }

    // Get first 10 sessions for display
    const { data: sessions, error: sessionsError } = await supabaseAdmin
      .from('verification_sessions')
      .select('id, external_reference, status, created_at')
      .eq('configuration_id', configurationId)
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })
      .limit(10);

    if (sessionsError) {
      console.error('Error fetching sessions:', sessionsError);
      statusCode = 500;
      error = 'Failed to fetch sessions';

      await Logger.logError({
        organizationId,
        errorType: 'sessions_fetch_error',
        errorMessage: error,
        component: 'configurations',
        operation: 'fetch_configuration_sessions',
        exceptionClass: 'DatabaseError',
        stackTrace: sessionsError.message,
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({ error }, { status: statusCode });
    }

    const durationMs = Date.now() - startTime;

    // Log successful API completion
    await Logger.logApiAccess(
      request,
      `/api/configurations/${configurationId}/sessions`,
      'GET',
      statusCode,
      durationMs,
      organizationId
    );

    return NextResponse.json({
      sessions: sessions || [],
      totalCount: count || 0
    });

  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('Configuration sessions API error:', err);

    await Logger.logError({
      organizationId,
      errorType: 'configuration_sessions_error',
      errorMessage: error,
      component: 'configurations',
      operation: 'fetch_configuration_sessions',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      `/api/configurations/${configurationId}/sessions`,
      'GET',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
} 