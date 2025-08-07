import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import Logger from '@/lib/logger'
import { getUserFromRequest, createUnauthorizedResponse } from '@/lib/auth-utils'

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  let statusCode = 200;
  let error: string | undefined;
  let organizationId: string | undefined;

  try {
    // Extract user and organization from authentication
    const user = await getUserFromRequest(request)
    if (!user) {
      return createUnauthorizedResponse('Authentication required to access dashboard stats')
    }

    organizationId = user.organizationId

    // Log dashboard stats request
    await Logger.logActivity({
      organizationId,
      userId: user.userId,
      actorType: 'user',
      action: 'read',
      resourceType: 'dashboard_stats',
      eventType: 'dashboard_stats_requested',
      eventCategory: 'analytics',
      severity: 'info',
      title: 'Dashboard Statistics Requested',
      description: 'Fetching verification statistics for dashboard',
      context: { organizationId, userId: user.userId },
      ...Logger.getRequestInfo(request)
    });

    // Get verification session statistics filtered by organization
    const { data: sessions, error: sessionsError } = await supabaseAdmin
      .from('verification_sessions')
      .select('id, status, created_at')
      .eq('organization_id', organizationId)
    
    if (sessionsError) {
      throw new Error(`Failed to fetch verification data: ${sessionsError.message}`);
    }

    // Calculate current period stats (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    
    const sixtyDaysAgo = new Date()
    sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60)

    const currentPeriodSessions = sessions?.filter(session => 
      new Date(session.created_at) >= thirtyDaysAgo
    ) || []

    const previousPeriodSessions = sessions?.filter(session => 
      new Date(session.created_at) >= sixtyDaysAgo && 
      new Date(session.created_at) < thirtyDaysAgo
    ) || []

    // Calculate stats for current period
    const totalCurrent = currentPeriodSessions.length
    const verifiedCurrent = currentPeriodSessions.filter(s => s.status === 'completed').length
    const pendingCurrent = currentPeriodSessions.filter(s => s.status === 'in_progress' || s.status === 'pending').length
    const failedCurrent = currentPeriodSessions.filter(s => s.status === 'failed' || s.status === 'rejected').length

    // Calculate stats for previous period
    const totalPrevious = previousPeriodSessions.length
    const verifiedPrevious = previousPeriodSessions.filter(s => s.status === 'completed').length
    const pendingPrevious = previousPeriodSessions.filter(s => s.status === 'in_progress' || s.status === 'pending').length
    const failedPrevious = previousPeriodSessions.filter(s => s.status === 'failed' || s.status === 'rejected').length

    // Calculate percentage changes
    const calculateChange = (current: number, previous: number): { value: string, trend: 'up' | 'down' } => {
      if (previous === 0) {
        return { value: current > 0 ? '+100%' : '0%', trend: 'up' }
      }
      const change = ((current - previous) / previous) * 100
      return {
        value: `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`,
        trend: change >= 0 ? 'up' : 'down'
      }
    }

    const stats = {
      total: {
        value: totalCurrent.toLocaleString(),
        change: calculateChange(totalCurrent, totalPrevious)
      },
      verified: {
        value: verifiedCurrent.toLocaleString(),
        change: calculateChange(verifiedCurrent, verifiedPrevious)
      },
      pending: {
        value: pendingCurrent.toLocaleString(),
        change: calculateChange(pendingCurrent, pendingPrevious)
      },
      failed: {
        value: failedCurrent.toLocaleString(),
        change: calculateChange(failedCurrent, failedPrevious)
      }
    }

    const durationMs = Date.now() - startTime;

    // Log successful stats retrieval
    await Logger.logActivity({
      organizationId,
      userId: user.userId,
      actorType: 'user',
      action: 'read',
      resourceType: 'dashboard_stats',
      eventType: 'dashboard_stats_retrieved',
      eventCategory: 'analytics',
      severity: 'info',
      title: 'Dashboard Statistics Retrieved Successfully',
      description: 'Dashboard statistics calculated and returned',
      context: {
        totalSessions: sessions?.length || 0,
        currentPeriodSessions: totalCurrent,
        verifiedSessions: verifiedCurrent,
        pendingSessions: pendingCurrent,
        failedSessions: failedCurrent,
        organizationId,
        userId: user.userId
      },
      ...Logger.getRequestInfo(request),
      durationMs
    });

    // Log API access and performance
    await Logger.logApiAccess(
      request,
      '/api/dashboard/stats',
      'GET',
      statusCode,
      durationMs,
      organizationId,
      user.userId
    );

    return NextResponse.json({ stats })
  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('Dashboard stats error:', err);

    await Logger.logError({
      organizationId,
      errorType: 'dashboard_stats_error',
      errorMessage: error,
      component: 'dashboard',
      operation: 'fetch_stats',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      '/api/dashboard/stats',
      'GET',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
} 