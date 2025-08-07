import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import Logger from '@/lib/logger'
import { getUserFromRequest, createUnauthorizedResponse } from '@/lib/auth-utils'

interface RouteParams {
  params: Promise<{
    id: string
  }>
}

// GET - Fetch a single configuration by ID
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
      return createUnauthorizedResponse('Authentication required to access configurations');
    }

    organizationId = user.organizationId;

    // Log configuration fetch request
    await Logger.logActivity({
      organizationId,
      userId: user.userId,
      actorType: 'user',
      action: 'read',
      resourceType: 'verification_configuration',
      resourceId: configurationId,
      eventType: 'configuration_details_requested',
      eventCategory: 'configuration_management',
      severity: 'info',
      title: 'Configuration Details Requested',
      description: `Fetching details for configuration ${configurationId}`,
      context: { configurationId },
      ...Logger.getRequestInfo(request)
    });

    const { data: configuration, error: fetchError } = await supabaseAdmin
      .from('verification_configurations')
      .select(`
        *,
        configuration_steps (*),
        configuration_rules (*)
      `)
      .eq('id', id)
      .eq('organization_id', organizationId)
      .single()

    if (fetchError) {
      console.error('Error fetching configuration:', fetchError)
      if (fetchError.code === 'PGRST116') {
        statusCode = 404;
        error = 'Configuration not found';
      } else {
        statusCode = 500;
        error = 'Failed to fetch configuration';
      }
      
      await Logger.logError({
        organizationId,
        errorType: 'configuration_fetch_error',
        errorMessage: error,
        component: 'configurations',
        operation: 'fetch_configuration_details',
        exceptionClass: 'DatabaseError',
        stackTrace: fetchError.message,
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({ error }, { status: statusCode })
    }

    // Transform verification_steps if it's a string
    let verificationSteps = configuration.verification_steps
    if (typeof verificationSteps === 'string') {
      try {
        verificationSteps = JSON.parse(verificationSteps)
      } catch {
        verificationSteps = {}
      }
    }

    // Transform other JSON fields
    const transformedConfiguration = {
      ...configuration,
      verification_steps: verificationSteps,
      required_documents: configuration.required_documents ? 
        (typeof configuration.required_documents === 'string' ? 
          JSON.parse(configuration.required_documents) : 
          configuration.required_documents) : [],
      optional_documents: configuration.optional_documents ? 
        (typeof configuration.optional_documents === 'string' ? 
          JSON.parse(configuration.optional_documents) : 
          configuration.optional_documents) : [],
      notification_events: configuration.notification_events ? 
        (typeof configuration.notification_events === 'string' ? 
          JSON.parse(configuration.notification_events) : 
          configuration.notification_events) : []
    }

    const durationMs = Date.now() - startTime;

    // Log successful API completion
    await Logger.logApiAccess(
      request,
      `/api/configurations/${id}`,
      'GET',
      statusCode,
      durationMs,
      organizationId,
      user.userId
    );

    await Logger.logActivity({
      organizationId,
      userId: user.userId,
      actorType: 'user',
      action: 'read',
      resourceType: 'verification_configuration',
      resourceId: configurationId,
      resourceName: configuration.name,
      eventType: 'configuration_details_retrieved',
      eventCategory: 'configuration_management',
      severity: 'info',
      title: 'Configuration Details Retrieved',
      description: `Successfully retrieved configuration "${configuration.name}"`,
      context: { 
        configurationName: configuration.name,
        configurationStatus: configuration.status,
        isDefault: configuration.is_default
      },
      ...Logger.getRequestInfo(request),
      durationMs
    });

    return NextResponse.json({ configuration: transformedConfiguration })
  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('Configuration details API error:', err);

    await Logger.logError({
      organizationId,
      errorType: 'configuration_details_error',
      errorMessage: error,
      component: 'configurations',
      operation: 'fetch_configuration_details',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      `/api/configurations/${configurationId}`,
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

// PUT - Update a configuration
export async function PUT(request: NextRequest, { params }: RouteParams) {
  const startTime = Date.now();
  let statusCode = 200;
  let error: string | undefined;
  let organizationId: string | undefined;
  let configurationId: string | undefined;

  try {
    const { id } = await params;
    configurationId = id;
    const body = await request.json()
    
    // Get authenticated user
    const user = getUserFromRequest(request);
    
    if (!user) {
      return createUnauthorizedResponse('Authentication required to update configurations');
    }

    organizationId = user.organizationId;

    // Log configuration update request
    await Logger.logActivity({
      organizationId,
      userId: user.userId,
      actorType: 'user',
      action: 'update',
      resourceType: 'verification_configuration',
      resourceId: configurationId,
      eventType: 'configuration_update_started',
      eventCategory: 'configuration_management',
      severity: 'info',
      title: 'Configuration Update Started',
      description: `Starting update for configuration ${configurationId}`,
      context: { 
        configurationId,
        hasNameChange: !!body.name,
        hasStepsChange: !!body.verification_steps,
        hasStatusChange: !!body.status
      },
      ...Logger.getRequestInfo(request),
      status: 'started'
    });

    // Prepare the update data
    const updateData = {
      ...body,
      verification_steps: JSON.stringify(body.verification_steps || {}),
      required_documents: JSON.stringify(body.required_documents || []),
      optional_documents: JSON.stringify(body.optional_documents || []),
      notification_events: JSON.stringify(body.notification_events || []),
      updated_at: new Date().toISOString()
    }

    console.log('Updating configuration with status:', body.status);
    console.log('Update data status field:', updateData.status);

    const { data: configuration, error: updateError } = await supabaseAdmin
      .from('verification_configurations')
      .update(updateData)
      .eq('id', id)
      .eq('organization_id', organizationId)
      .select()
      .single()

    if (updateError) {
      console.error('Error updating configuration:', updateError)
      if (updateError.code === 'PGRST116') {
        statusCode = 404;
        error = 'Configuration not found';
      } else {
        statusCode = 500;
        error = 'Failed to update configuration';
      }

      await Logger.logError({
        organizationId,
        errorType: 'configuration_update_error',
        errorMessage: error,
        component: 'configurations',
        operation: 'update_configuration',
        exceptionClass: 'DatabaseError',
        stackTrace: updateError.message,
        inputData: { hasNameChange: !!body.name, hasStepsChange: !!body.verification_steps },
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({ error }, { status: statusCode })
    }

    const durationMs = Date.now() - startTime;

    // Log successful update
    await Logger.logActivity({
      organizationId,
      userId: user.userId,
      actorType: 'user',
      action: 'update',
      resourceType: 'verification_configuration',
      resourceId: configurationId,
      resourceName: configuration.name,
      eventType: 'configuration_updated',
      eventCategory: 'configuration_management',
      severity: 'info',
      title: 'Configuration Updated Successfully',
      description: `Configuration "${configuration.name}" updated successfully`,
      context: { 
        configurationName: configuration.name,
        configurationStatus: configuration.status,
        isDefault: configuration.is_default
      },
      ...Logger.getRequestInfo(request),
      status: 'completed',
      durationMs
    });

    await Logger.logApiAccess(
      request,
      `/api/configurations/${id}`,
      'PUT',
      statusCode,
      durationMs,
      organizationId,
      user.userId
    );

    return NextResponse.json({ 
      message: 'Configuration updated successfully',
      configuration 
    })
  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('Update configuration error:', err);

    await Logger.logError({
      organizationId,
      errorType: 'configuration_update_error',
      errorMessage: error,
      component: 'configurations',
      operation: 'update_configuration',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      `/api/configurations/${configurationId}`,
      'PUT',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE - Delete a configuration
export async function DELETE(request: NextRequest, { params }: RouteParams) {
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
      return createUnauthorizedResponse('Authentication required to delete configurations');
    }

    organizationId = user.organizationId;

    // Check if this is a force cascade delete
    const { searchParams } = new URL(request.url);
    const forceCascade = searchParams.get('forceCascade') === 'true';

    // Get configuration details first for logging (with org filter)
    const { data: configToDelete, error: configError } = await supabaseAdmin
      .from('verification_configurations')
      .select('name, status, is_default, organization_id')
      .eq('id', id)
      .eq('organization_id', organizationId)
      .single();

    if (configError) {
      console.error('Error fetching configuration for deletion:', configError);
      statusCode = 404;
      error = 'Configuration not found or access denied';
      
      await Logger.logError({
        organizationId,
        errorType: 'configuration_not_found',
        errorMessage: error,
        component: 'configurations',
        operation: 'delete_configuration',
        exceptionClass: 'DatabaseError',
        stackTrace: configError.message,
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({ error }, { status: statusCode });
    }

    // Log configuration deletion attempt
    await Logger.logActivity({
      organizationId,
      userId: user.userId,
      actorType: 'user',
      action: 'delete',
      resourceType: 'verification_configuration',
      resourceId: configurationId,
      resourceName: configToDelete.name,
      eventType: 'configuration_deletion_started',
      eventCategory: 'configuration_management',
      severity: 'warning',
      title: 'Configuration Deletion Attempt',
      description: `Attempting to delete configuration "${configToDelete.name}"${forceCascade ? ' with cascade deletion' : ''}`,
      context: { 
        configurationName: configToDelete.name,
        configurationStatus: configToDelete.status,
        isDefault: configToDelete.is_default,
        forceCascade
      },
      ...Logger.getRequestInfo(request),
      status: 'started'
    });

    // Check if configuration is being used by any verification sessions
    const { data: sessions, error: sessionsError, count: sessionCount } = await supabaseAdmin
      .from('verification_sessions')
      .select('id, external_reference, status, created_at', { count: 'exact' })
      .eq('configuration_id', id)
      .eq('organization_id', organizationId);

    if (sessionsError) {
      console.error('Error checking configuration usage:', sessionsError);
      statusCode = 500;
      error = 'Failed to check configuration usage';

      await Logger.logError({
        organizationId,
        errorType: 'configuration_usage_check_error',
        errorMessage: error,
        component: 'configurations',
        operation: 'delete_configuration',
        exceptionClass: 'DatabaseError',
        stackTrace: sessionsError.message,
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({ error }, { status: statusCode });
    }

    // If there are sessions and it's not a force cascade, block deletion
    if (sessions && sessions.length > 0 && !forceCascade) {
      statusCode = 400;
      error = 'Cannot delete configuration that is being used by verification sessions';

      // Log detailed information about why deletion failed
      await Logger.logActivity({
        organizationId,
        userId: user.userId,
        actorType: 'user',
        action: 'delete',
        resourceType: 'verification_configuration',
        resourceId: configurationId,
        resourceName: configToDelete.name,
        eventType: 'configuration_deletion_blocked',
        eventCategory: 'configuration_management',
        severity: 'warning',
        title: 'Configuration Deletion Blocked',
        description: `Cannot delete configuration "${configToDelete.name}" - still in use by ${sessions.length} verification session(s)`,
        context: { 
          configurationName: configToDelete.name,
          sessionCount: sessions.length,
          blockingSessionIds: sessions.map(s => s.id),
          blockingSessions: sessions.slice(0, 5).map(s => ({
            id: s.id,
            external_reference: s.external_reference,
            status: s.status,
            created_at: s.created_at
          }))
        },
        ...Logger.getRequestInfo(request),
        status: 'failed',
        errorMessage: error
      });

      return NextResponse.json({ 
        error,
        details: {
          sessionCount: sessions.length,
          message: `This configuration is currently being used by ${sessions.length} verification session(s). Use force cascade to delete anyway.`
        }
      }, { status: statusCode });
    }

    // If force cascade and there are sessions, delete them first
    if (forceCascade && sessions && sessions.length > 0) {
      await Logger.logActivity({
        organizationId,
        userId: user.userId,
        actorType: 'user',
        action: 'delete',
        resourceType: 'verification_session',
        eventType: 'cascade_session_deletion_started',
        eventCategory: 'configuration_management',
        severity: 'warning',
        title: 'Cascade Session Deletion Started',
        description: `Deleting ${sessions.length} sessions before configuration deletion`,
        context: { 
          configurationId,
          configurationName: configToDelete.name,
          sessionCount: sessions.length,
          sessionIds: sessions.map(s => s.id)
        },
        ...Logger.getRequestInfo(request)
      });

      // Delete all related sessions first
      const { error: deleteSessionsError } = await supabaseAdmin
        .from('verification_sessions')
        .delete()
        .eq('configuration_id', id)
        .eq('organization_id', organizationId);

      if (deleteSessionsError) {
        console.error('Error deleting related sessions:', deleteSessionsError);
        statusCode = 500;
        error = 'Failed to delete related sessions';

        await Logger.logError({
          organizationId,
          errorType: 'session_deletion_error',
          errorMessage: error,
          component: 'configurations',
          operation: 'cascade_delete_sessions',
          exceptionClass: 'DatabaseError',
          stackTrace: deleteSessionsError.message,
          ...Logger.getRequestInfo(request)
        });

        return NextResponse.json({ error }, { status: statusCode });
      }

      await Logger.logActivity({
        organizationId,
        userId: user.userId,
        actorType: 'user',
        action: 'delete',
        resourceType: 'verification_session',
        eventType: 'cascade_sessions_deleted',
        eventCategory: 'configuration_management',
        severity: 'warning',
        title: 'Related Sessions Deleted',
        description: `Successfully deleted ${sessions.length} sessions`,
        context: { 
          configurationId,
          configurationName: configToDelete.name,
          deletedSessionCount: sessions.length
        },
        ...Logger.getRequestInfo(request)
      });
    }

    // Delete the configuration
    const { error: deleteError } = await supabaseAdmin
      .from('verification_configurations')
      .delete()
      .eq('id', id)
      .eq('organization_id', organizationId);

    if (deleteError) {
      console.error('Error deleting configuration:', deleteError);
      statusCode = 500;
      error = 'Failed to delete configuration';

      await Logger.logError({
        organizationId,
        errorType: 'configuration_deletion_error',
        errorMessage: error,
        component: 'configurations',
        operation: 'delete_configuration',
        exceptionClass: 'DatabaseError',
        stackTrace: deleteError.message,
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({ error }, { status: statusCode });
    }

    const durationMs = Date.now() - startTime;

    // Log successful deletion
    await Logger.logActivity({
      organizationId,
      userId: user.userId,
      actorType: 'user',
      action: 'delete',
      resourceType: 'verification_configuration',
      resourceId: configurationId,
      resourceName: configToDelete.name,
      eventType: 'configuration_deleted',
      eventCategory: 'configuration_management',
      severity: 'warning',
      title: 'Configuration Deleted Successfully',
      description: `Configuration "${configToDelete.name}" deleted successfully${forceCascade && sessionCount ? ` along with ${sessionCount} related sessions` : ''}`,
      context: { 
        configurationName: configToDelete.name,
        wasDefault: configToDelete.is_default,
        previousStatus: configToDelete.status,
        deletedWithSessions: forceCascade && sessionCount ? sessionCount : 0
      },
      ...Logger.getRequestInfo(request),
      status: 'completed',
      durationMs
    });

    await Logger.logSecurity({
      organizationId,
      eventType: 'configuration_deleted',
      eventSubtype: forceCascade ? 'cascade_deletion' : 'simple_deletion',
      severity: forceCascade ? 'high' : 'medium',
      userId: user.userId,
      description: `Configuration deleted${forceCascade ? ' with cascade' : ''}`,
      details: {
        configurationId,
        configurationName: configToDelete.name,
        deletedSessions: forceCascade && sessionCount ? sessionCount : 0,
        reason: 'User-initiated deletion'
      },
      riskScore: forceCascade ? 8 : 5,
      riskFactors: forceCascade ? 'Cascade deletion of configuration with sessions' : 'Configuration deletion',
      actionTaken: 'Configuration and related data deleted',
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      `/api/configurations/${id}`,
      'DELETE',
      statusCode,
      durationMs,
      organizationId,
      user.userId
    );

    return NextResponse.json({ 
      success: true,
      message: `Configuration "${configToDelete.name}" deleted successfully${forceCascade && sessionCount ? ` along with ${sessionCount} related sessions` : ''}`
    })

  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('Delete configuration error:', err);

    await Logger.logError({
      organizationId,
      errorType: 'configuration_deletion_error',
      errorMessage: error,
      component: 'configurations',
      operation: 'delete_configuration',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      `/api/configurations/${configurationId}`,
      'DELETE',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}