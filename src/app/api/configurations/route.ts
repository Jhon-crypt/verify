import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import Logger from '@/lib/logger'
import { getUserFromRequest, createUnauthorizedResponse } from '@/lib/auth-utils'

interface ConfigurationRow {
  id: string
  name: string
  description: string | null
  status: string
  is_default: boolean
  verification_steps: unknown
  liveness_type: string
  usage_count: number | null
  success_rate: number | null
  avg_completion_time_minutes: number | null
  public_url: string | null
  created_at: string
  updated_at: string
  created_by_user_id: string | null
  verification_sessions: { count: number }[]
}

// Generate a short, unique ID for public URLs
function generateShortId(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 8; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

// GET - Fetch all configurations for an organization
export async function GET(request: NextRequest) {
  const startTime = Date.now();
  let statusCode = 200;
  let error: string | undefined;
  let organizationId: string | undefined;

  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') || ''
    const page = parseInt(searchParams.get('page') || '0')
    const limit = parseInt(searchParams.get('limit') || '10')
    const offset = page * limit

    // Note: Removed API-level read logging to avoid duplicates with frontend page view logging

    const user = getUserFromRequest(request);
    if (!user) {
      return createUnauthorizedResponse('Authentication required to access configurations');
    }

    organizationId = user.organizationId;

    let query = supabaseAdmin
      .from('verification_configurations')
      .select(`
        id,
        name,
        description,
        status,
        is_default,
        verification_steps,
        liveness_type,
        public_url,
        created_at,
        updated_at,
        created_by_user_id,
        verification_sessions(count)
      `)
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })

    // Apply search filter
    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`)
    }

    // Apply status filter
    if (status && status !== 'all') {
      query = query.eq('status', status)
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1)

    const { data: configurations, error: fetchError } = await query

    if (fetchError) {
      throw new Error(`Failed to fetch configurations: ${fetchError.message}`);
    }

    // Get total count for pagination
    let countQuery = supabaseAdmin
      .from('verification_configurations')
      .select('id', { count: 'exact', head: true })
      .eq('organization_id', organizationId)

    if (search) {
      countQuery = countQuery.or(`name.ilike.%${search}%,description.ilike.%${search}%`)
    }

    if (status && status !== 'all') {
      countQuery = countQuery.eq('status', status)
    }

    const { count, error: countError } = await countQuery

    if (countError) {
      console.error('Error counting configurations:', countError)
      await Logger.logError({
        organizationId,
        errorType: 'database_error',
        errorMessage: `Failed to count configurations: ${countError.message}`,
        component: 'configurations',
        operation: 'count_configurations',
        ...Logger.getRequestInfo(request)
      });
    }

    // Transform the data to match frontend expectations
    const transformedConfigurations = (configurations as ConfigurationRow[])?.map(config => ({
      id: config.id,
      name: config.name,
      description: config.description,
      status: config.status,
      isDefault: config.is_default,
      services: extractServicesFromSteps(config.verification_steps),
      livenessType: config.liveness_type,
      usageCount: config.verification_sessions?.[0]?.count || 0,
      successRate: 0, // We'll calculate this later if needed
      avgCompletionTime: 0, // We'll calculate this later if needed
      createdBy: 'System', // Will be populated when we add user lookup
      created: formatDate(config.created_at),
      updated: formatDate(config.updated_at),
      publicUrl: config.public_url
    })) || []

    const durationMs = Date.now() - startTime;

    // Log successful API completion
    await Logger.logApiAccess(
      request,
      '/api/configurations',
      'GET',
      statusCode,
      durationMs,
      organizationId
    );

    // Note: Removed duplicate activity logging

    return NextResponse.json({
      configurations: transformedConfigurations,
      totalCount: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit)
    })
  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('Configurations API error:', err);

    await Logger.logError({
      organizationId,
      errorType: 'configurations_fetch_error',
      errorMessage: error,
      component: 'configurations',
      operation: 'fetch_configurations',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      '/api/configurations',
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

// POST - Create a new configuration
export async function POST(request: NextRequest) {
  const startTime = Date.now();
  let statusCode = 201;
  let error: string | undefined;
  let organizationId: string | undefined;
  let configurationId: string | undefined;

  try {
    const body = await request.json()
    const {
      name,
      description,
      status,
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
      webhook_url,
      notification_events,
      data_retention_days,
      encryption_required,
      compliance_level,
      created_by_user_id // In production, get this from authenticated user
    } = body

    const user = getUserFromRequest(request);
    if (!user) {
      return createUnauthorizedResponse('Authentication required to create configurations');
    }

    organizationId = user.organizationId;

    // Log configuration creation attempt
    await Logger.logActivity({
      organizationId,
      userId: created_by_user_id,
      actorType: 'user',
      action: 'create',
      resourceType: 'verification_configuration',
      eventType: 'configuration_creation_started',
      eventCategory: 'configuration_management',
      severity: 'info',
      title: 'Configuration Creation Started',
      description: `Starting verification configuration creation: ${name} with status: ${status}`,
      context: {
        name,
        status,
        livenessType: liveness_type,
        hasWebhook: !!webhook_url,
        verificationSteps: verification_steps,
        organizationId
      },
      ...Logger.getRequestInfo(request),
      status: 'started'
    });

    // Validate required fields
    if (!name || !verification_steps) {
      statusCode = 400;
      error = 'Name and verification steps are required';

      await Logger.logError({
        organizationId,
        errorType: 'validation_error',
        errorMessage: error,
        component: 'configurations',
        operation: 'create_configuration',
        inputData: { name, hasVerificationSteps: !!verification_steps },
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({ 
        error 
      }, { status: statusCode })
    }

    // Create the configuration
    const configData: Record<string, unknown> = {
      name,
      description,
      status: status || 'draft', // Include status field with default fallback
      verification_steps: JSON.stringify(verification_steps),
      required_documents: JSON.stringify(required_documents || []),
      optional_documents: JSON.stringify(optional_documents || []),
      liveness_required: liveness_required ?? true,
      liveness_type: liveness_type || 'active',
      face_match_required: face_match_required ?? true,
      face_match_threshold: face_match_threshold || 0.85,
      document_verification_enabled: document_verification_enabled ?? true,
      ocr_enabled: ocr_enabled ?? true,
      manual_review_required: manual_review_required ?? false,
      min_document_quality: min_document_quality || 0.7,
      min_face_quality: min_face_quality || 0.7,
      session_timeout_minutes: session_timeout_minutes || 30,
      max_retry_attempts: max_retry_attempts || 3,
      retry_delay_seconds: retry_delay_seconds || 5,
      webhook_url,
      notification_events: JSON.stringify(notification_events || []),
      data_retention_days: data_retention_days || 90,
      encryption_required: encryption_required ?? true,
      compliance_level: compliance_level || 'standard',
      organization_id: organizationId,
      created_by_user_id: created_by_user_id || user.userId
    };

    console.log('Creating configuration with status:', status);
    console.log('Config data status field:', configData.status);

    // Try to add public_url if column exists
    try {
      configData.public_url = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/verify/${generateShortId()}`;
    } catch {
      console.log('public_url column not available yet, skipping');
    }

    const { data: configuration, error: createError } = await supabaseAdmin
      .from('verification_configurations')
      .insert(configData)
      .select()
      .single()

    if (createError) {
      throw new Error(`Failed to create configuration: ${createError.message}`);
    }

    configurationId = configuration.id;

    // Log successful configuration creation
    await Logger.logActivity({
      organizationId,
      userId: created_by_user_id,
      actorType: 'user',
      action: 'create',
      resourceType: 'verification_configuration',
      resourceId: configurationId,
      resourceName: name,
      eventType: 'configuration_created',
      eventCategory: 'configuration_management',
      severity: 'info',
      title: 'Verification Configuration Created Successfully',
      description: `Verification configuration "${name}" created successfully`,
      context: {
        configurationId,
        name,
        livenessType: liveness_type || 'active',
        publicUrl: configuration.public_url,
        webhookConfigured: !!webhook_url,
        complianceLevel: compliance_level || 'standard'
      },
      ...Logger.getRequestInfo(request),
      status: 'completed'
    });

    const durationMs = Date.now() - startTime;

    // Log API access and performance
    await Logger.logApiAccess(
      request,
      '/api/configurations',
      'POST',
      statusCode,
      durationMs,
      organizationId,
      created_by_user_id
    );

    return NextResponse.json({ 
      message: 'Configuration created successfully',
      configuration,
      publicUrl: configuration.public_url
    }, { status: 201 })
  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('Create configuration error:', err);

    await Logger.logError({
      organizationId,
      errorType: 'configuration_creation_error',
      errorMessage: error,
      component: 'configurations',
      operation: 'create_configuration',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      '/api/configurations',
      'POST',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Helper functions
function extractServicesFromSteps(verificationSteps: unknown): string[] {
  if (!verificationSteps) return []
  
  try {
    const steps = typeof verificationSteps === 'string' 
      ? JSON.parse(verificationSteps) 
      : verificationSteps as Record<string, unknown>
    
    const services: string[] = []
    
    // Check User Data section - if any user data fields are enabled
    if (steps.user_data_enabled || 
        (steps.user_data_fields && Object.values(steps.user_data_fields).some((field: unknown) => field === true))) {
      services.push('User Data')
    }
    
    // Check Government Data section - if any government data fields are enabled  
    if (steps.government_data_enabled ||
        (steps.government_data_fields && Object.values(steps.government_data_fields).some((field: unknown) => field === true))) {
      services.push('Government Data')
    }
    
    // Check Verification section - if any verification fields are enabled
    if (steps.liveness_active_enabled || steps.liveness_passive_enabled || 
        steps.face_match_enabled || steps.email_verification_enabled || 
        steps.phone_verification_enabled ||
        (steps.verification_fields && Object.values(steps.verification_fields).some((field: unknown) => field === true))) {
      services.push('Verification')
    }
    
    // Check Application section - if any application settings are configured
    if (steps.application_settings && 
        (steps.application_settings.showTopBarColor || 
         steps.application_settings.showButtonColor || 
         steps.application_settings.showCustomMessage)) {
      services.push('Application')
    }
    
    return services
  } catch {
    console.error('Error parsing verification steps')
    return []
  }
}

function formatDate(dateString: string): string {
  try {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit'
    })
  } catch {
    return 'Invalid date'
  }
} 