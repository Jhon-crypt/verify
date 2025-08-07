import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import Logger from '@/lib/logger';
import { createAuthenticatedHandler } from '../../middleware/auth';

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

// GET /api/v1/verification/configurations - List configurations for organization
async function getHandler(request: NextRequest, context: HandlerContext, authResult: AuthResult) {
  const startTime = Date.now();
  let statusCode = 200;
  let error: string | undefined;
  let organizationId: string | undefined;

  try {
    organizationId = authResult.organizationId;
    const { searchParams } = new URL(request.url);
    
    // Query parameters
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 100);
    const offset = parseInt(searchParams.get('offset') || '0');
    const status = searchParams.get('status'); // draft, published, archived

    // Log configuration list attempt
    await Logger.logActivity({
      organizationId,
      actorType: 'api_key',
      action: 'read',
      resourceType: 'verification_configurations',
      eventType: 'configurations_list_started',
      eventCategory: 'api',
      severity: 'info',
      title: 'Configurations List Started (API v1)',
      description: 'API client requesting organization configurations list',
      context: {
        organizationId,
        limit,
        offset,
        statusFilter: status,
        apiVersion: 'v1'
      },
      ...Logger.getRequestInfo(request),
      status: 'started'
    });

    // Build query
    let query = supabase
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
        session_timeout_minutes,
        usage_count,
        success_rate,
        avg_completion_time_minutes,
        public_url,
        created_at,
        updated_at
      `)
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    // Apply status filter if provided
    if (status && ['draft', 'published', 'archived'].includes(status)) {
      query = query.eq('status', status);
    }

    const { data: configurations, error: configError } = await query;

    if (configError) {
      statusCode = 500;
      error = 'Failed to fetch configurations';
      console.error('Configurations fetch error:', configError);

      await Logger.logError({
        organizationId,
        errorType: 'configurations_fetch_error',
        errorMessage: error,
        component: 'verification_api_v1',
        operation: 'list_configurations',
        inputData: { limit, offset, status },
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({
        error: 'Internal server error',
        message: error
      }, { status: statusCode });
    }

    // Get total count for pagination
    let countQuery = supabase
      .from('verification_configurations')
      .select('id', { count: 'exact', head: true })
      .eq('organization_id', organizationId);

    if (status && ['draft', 'published', 'archived'].includes(status)) {
      countQuery = countQuery.eq('status', status);
    }

    const { count: totalCount, error: countError } = await countQuery;

    if (countError) {
      console.error('Count query error:', countError);
    }

    // Process configurations to parse JSON fields
    const processedConfigurations = configurations?.map(config => {
      // Parse JSON fields
      let verificationSteps;
      let requiredDocuments;
      let optionalDocuments;

      try {
        verificationSteps = typeof config.verification_steps === 'string' 
          ? JSON.parse(config.verification_steps) 
          : config.verification_steps;
      } catch {
        verificationSteps = {};
      }

      try {
        requiredDocuments = typeof config.required_documents === 'string'
          ? JSON.parse(config.required_documents)
          : config.required_documents || [];
      } catch {
        requiredDocuments = [];
      }

      try {
        optionalDocuments = typeof config.optional_documents === 'string'
          ? JSON.parse(config.optional_documents)
          : config.optional_documents || [];
      } catch {
        optionalDocuments = [];
      }

      return {
        ...config,
        verification_steps: verificationSteps,
        required_documents: requiredDocuments,
        optional_documents: optionalDocuments,
        // Add computed fields
        total_documents: requiredDocuments.length + optionalDocuments.length,
        has_liveness: config.liveness_required || false,
        has_face_match: config.face_match_required || false,
        has_document_verification: config.document_verification_enabled || false
      };
    }) || [];

    const durationMs = Date.now() - startTime;

    // Log successful configurations fetch
    await Logger.logActivity({
      organizationId,
      actorType: 'api_key',
      action: 'read',
      resourceType: 'verification_configurations',
      eventType: 'configurations_list_completed',
      eventCategory: 'api',
      severity: 'info',
      title: 'Configurations List Completed (API v1)',
      description: 'Organization configurations retrieved successfully',
      context: {
        organizationId,
        configurationsCount: processedConfigurations.length,
        totalCount: totalCount || 0,
        limit,
        offset,
        statusFilter: status,
        apiVersion: 'v1',
        durationMs
      },
      ...Logger.getRequestInfo(request),
      status: 'completed'
    });

    // Log API access and performance
    await Logger.logApiAccess(
      request,
      '/api/v1/verification/configurations',
      'GET',
      statusCode,
      durationMs,
      organizationId
    );

    return NextResponse.json({
      success: true,
      data: {
        configurations: processedConfigurations,
        pagination: {
          total: totalCount || 0,
          limit,
          offset,
          has_more: totalCount ? offset + limit < totalCount : false
        }
      }
    });

  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('List configurations error:', err);

    await Logger.logError({
      organizationId,
      errorType: 'configurations_list_error',
      errorMessage: error,
      component: 'verification_api_v1',
      operation: 'list_configurations',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      '/api/v1/verification/configurations',
      'GET',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json({
      error: 'Internal server error',
      message: 'An error occurred while fetching configurations'
    }, { status: 500 });
  }
}

// Export the authenticated GET handler
export const GET = createAuthenticatedHandler(getHandler); 