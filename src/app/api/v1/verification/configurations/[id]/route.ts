import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import Logger from '@/lib/logger';
import { createAuthenticatedHandler } from '../../../middleware/auth';

interface HandlerContext {
  params: Promise<{ [key: string]: string | string[] }>;
}

interface AuthResult {
  isValid: boolean;
  organizationId?: string;
  apiKeyId?: string;
  error?: string;
}

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// GET /api/v1/verification/configurations/[id] - Get verification options for a configuration
async function getHandler(request: NextRequest, context: HandlerContext, authResult: AuthResult) {
  const startTime = Date.now();
  let statusCode = 200;
  let error: string | undefined;
  let organizationId: string | undefined;
  let configurationId: string | undefined;

  try {
    organizationId = authResult.organizationId;
    const params = await context.params;
    configurationId = Array.isArray(params.id) ? params.id[0] : params.id;

    if (!configurationId) {
      statusCode = 400;
      error = 'Configuration ID is required';

      return NextResponse.json({
        error: 'Invalid request',
        message: error
      }, { status: statusCode });
    }

    // Log configuration fetch attempt
    await Logger.logActivity({
      organizationId,
      actorType: 'api_key',
      action: 'read',
      resourceType: 'verification_configuration',
      resourceId: configurationId,
      eventType: 'configuration_fetch_started',
      eventCategory: 'api',
      severity: 'info',
      title: 'Configuration Fetch Started (API v1)',
      description: 'API client requesting configuration verification options',
      context: {
        configurationId,
        organizationId,
        apiVersion: 'v1'
      },
      ...Logger.getRequestInfo(request),
      status: 'started'
    });

    // Fetch the configuration
    const { data: config, error: configError } = await supabase
      .from('verification_configurations')
      .select(`
        id,
        name,
        description,
        status,
        version,
        is_default,
        verification_steps,
        required_documents,
        optional_documents,
        liveness_required,
        liveness_type,
        face_match_required,
        face_match_threshold,
        document_verification_enabled,
        ocr_enabled,
        manual_review_required,
        min_document_quality,
        min_face_quality,
        session_timeout_minutes,
        max_retry_attempts,
        retry_delay_seconds,
        data_retention_days,
        encryption_required,
        compliance_level,
        usage_count,
        success_rate,
        avg_completion_time_minutes,
        public_url,
        created_at,
        updated_at
      `)
      .eq('id', configurationId)
      .eq('organization_id', organizationId)
      .single();

    if (configError) {
      if (configError.code === 'PGRST116') {
        statusCode = 404;
        error = 'Configuration not found';
      } else {
        statusCode = 500;
        error = 'Failed to fetch configuration';
        console.error('Configuration fetch error:', configError);
      }

      await Logger.logError({
        organizationId,
        errorType: 'configuration_fetch_error',
        errorMessage: error,
        component: 'verification_api_v1',
        operation: 'get_configuration_options',
        inputData: { configurationId },
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({
        error: 'Configuration not found',
        message: error
      }, { status: statusCode });
    }

    // Parse verification steps
    let verificationSteps;
    try {
      verificationSteps = typeof config.verification_steps === 'string' 
        ? JSON.parse(config.verification_steps) 
        : config.verification_steps;
    } catch (parseError) {
      console.error('Error parsing verification steps:', parseError);
      verificationSteps = {};
    }

    // Parse document arrays
    let requiredDocuments;
    let optionalDocuments;
    try {
      requiredDocuments = typeof config.required_documents === 'string'
        ? JSON.parse(config.required_documents)
        : config.required_documents || [];
      optionalDocuments = typeof config.optional_documents === 'string'
        ? JSON.parse(config.optional_documents)
        : config.optional_documents || [];
    } catch (parseError) {
      console.error('Error parsing document arrays:', parseError);
      requiredDocuments = [];
      optionalDocuments = [];
    }

    // Build response data to match the list configurations format
    const responseData = {
      id: config.id,
      name: config.name,
      description: config.description,
      status: config.status,
      version: config.version,
      is_default: config.is_default,
      verification_steps: verificationSteps,
      required_documents: requiredDocuments,
      optional_documents: optionalDocuments,
      liveness_required: config.liveness_required || false,
      liveness_type: config.liveness_type || 'active',
      face_match_required: config.face_match_required || false,
      face_match_threshold: config.face_match_threshold || 0.85,
      document_verification_enabled: config.document_verification_enabled || false,
      ocr_enabled: config.ocr_enabled || false,
      manual_review_required: config.manual_review_required || false,
      min_document_quality: config.min_document_quality || 0.7,
      min_face_quality: config.min_face_quality || 0.7,
      session_timeout_minutes: config.session_timeout_minutes || 30,
      max_retry_attempts: config.max_retry_attempts || 3,
      retry_delay_seconds: config.retry_delay_seconds || 5,
      data_retention_days: config.data_retention_days || 90,
      encryption_required: config.encryption_required || false,
      compliance_level: config.compliance_level || 'standard',
      usage_count: config.usage_count || 0,
      success_rate: config.success_rate || null,
      avg_completion_time_minutes: config.avg_completion_time_minutes || null,
      public_url: config.public_url || null,
      // Add computed fields to match list format
      total_documents: requiredDocuments.length + optionalDocuments.length,
      has_liveness: config.liveness_required || false,
      has_face_match: config.face_match_required || false,
      has_document_verification: config.document_verification_enabled || false,
      created_at: config.created_at,
      updated_at: config.updated_at
    };

    const durationMs = Date.now() - startTime;

    // Log successful configuration fetch
    await Logger.logActivity({
      organizationId,
      actorType: 'api_key',
      action: 'read',
      resourceType: 'verification_configuration',
      resourceId: configurationId,
      eventType: 'configuration_fetch_completed',
      eventCategory: 'api',
      severity: 'info',
      title: 'Configuration Fetch Completed (API v1)',
      description: 'Configuration verification options retrieved successfully',
      context: {
        configurationId,
        configurationName: config.name,
        status: config.status,
        hasVerificationSteps: !!verificationSteps,
        apiVersion: 'v1',
        durationMs
      },
      ...Logger.getRequestInfo(request),
      status: 'completed'
    });

    // Log API access and performance
    await Logger.logApiAccess(
      request,
      `/api/v1/verification/configurations/${configurationId}`,
      'GET',
      statusCode,
      durationMs,
      organizationId
    );

    return NextResponse.json({
      success: true,
      data: responseData
    });

  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('Get configuration options error:', err);

    await Logger.logError({
      organizationId,
      errorType: 'configuration_options_fetch_error',
      errorMessage: error,
      component: 'verification_api_v1',
      operation: 'get_configuration_options',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      inputData: { configurationId },
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      `/api/v1/verification/configurations/${configurationId}`,
      'GET',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json({
      error: 'Internal server error',
      message: 'An error occurred while fetching configuration options'
    }, { status: 500 });
  }
}

// Export the authenticated GET handler
export const GET = createAuthenticatedHandler(getHandler); 