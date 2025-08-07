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

interface CreateSessionRequest {
  configuration_id: string;
  external_id?: string;
  redirect: boolean;
  user_data: {
    first_name: string;
    middle_name: string;
    last_name: string;
    email: string;
    phone: string;
    date_of_birth: string;
    address: string;
  };
  metadata?: Record<string, unknown>;
  webhook_url: string;
  redirect_url?: string;
}

interface VerificationSteps {
  user_data_enabled?: boolean;
  government_data_enabled?: boolean;
  liveness_active_enabled?: boolean;
  liveness_passive_enabled?: boolean;
}

// GET /api/v1/verification/sessions - List verification sessions
async function getHandler(request: NextRequest, context: HandlerContext, authResult: AuthResult) {
  const startTime = Date.now();
  let statusCode = 200;
  let error: string | undefined;
  let organizationId: string | undefined;

  try {
    organizationId = authResult.organizationId;
    const searchParams = request.nextUrl.searchParams;
    
    const page = parseInt(searchParams.get('page') || '1');
    const limit = Math.min(parseInt(searchParams.get('limit') || '25'), 100);
    const status = searchParams.get('status');
    const external_id = searchParams.get('external_id');
    
    const offset = (page - 1) * limit;

    // Log verification sessions list request
    await Logger.logActivity({
      organizationId,
      actorType: 'api_key',
      action: 'read',
      resourceType: 'verification_session',
      eventType: 'verification_sessions_list_requested',
      eventCategory: 'verification',
      severity: 'info',
      title: 'Verification Sessions List Requested (API v1)',
      description: `API client requesting verification sessions list (page ${page}, limit ${limit})`,
      context: {
        page,
        limit,
        status: status || 'all',
        external_id,
        organizationId,
        apiVersion: 'v1'
      },
      ...Logger.getRequestInfo(request)
    });

    let query = supabase
      .from('verification_sessions')
      .select(`
        id,
        external_reference,
        status,
        overall_score,
        configuration_id,
        expires_at,
        completed_at,
        created_at,
        updated_at,
        result_data,
        customers!inner(
          id,
          full_name,
          email,
          phone,
          date_of_birth
        )
      `)
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) {
      query = query.eq('status', status);
    }

    if (external_id) {
      query = query.eq('external_reference', external_id);
    }

    const { data: sessions, error: fetchError, count } = await query;

    if (fetchError) {
      throw new Error(`Failed to fetch verification sessions: ${fetchError.message}`);
    }

    const totalPages = Math.ceil((count || 0) / limit);
    const durationMs = Date.now() - startTime;

    // Log successful API completion
    await Logger.logApiAccess(
      request,
      '/api/v1/verification/sessions',
      'GET',
      statusCode,
      durationMs,
      organizationId
    );

    await Logger.logActivity({
      organizationId,
      actorType: 'api_key',
      action: 'read',
      resourceType: 'verification_session',
      eventType: 'verification_sessions_list_retrieved',
      eventCategory: 'verification',
      severity: 'info',
      title: 'Verification Sessions Retrieved Successfully (API v1)',
      description: `Retrieved ${sessions?.length || 0} verification sessions`,
      context: {
        sessionsCount: sessions?.length || 0,
        totalCount: count || 0,
        page,
        limit,
        filters: { status, external_id },
        apiVersion: 'v1'
      },
      ...Logger.getRequestInfo(request),
      durationMs
    });

    return NextResponse.json({
      success: true,
      data: sessions,
      pagination: {
        page,
        limit,
        total: count || 0,
        total_pages: totalPages,
        has_next: page < totalPages,
        has_prev: page > 1
      }
    });

  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('Sessions API error:', err);

    await Logger.logError({
      organizationId,
      errorType: 'verification_sessions_fetch_error',
      errorMessage: error,
      component: 'verification_api_v1',
      operation: 'fetch_verification_sessions',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      '/api/v1/verification/sessions',
      'GET',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: 'An error occurred while processing your request'
      },
      { status: 500 }
    );
  }
}

// Export the authenticated GET handler
export const GET = createAuthenticatedHandler(getHandler);

// POST /api/v1/verification/sessions - Create a new verification session
async function postHandler(request: NextRequest, context: HandlerContext, authResult: AuthResult) {
  const startTime = Date.now();
  let statusCode = 201;
  let error: string | undefined;
  let organizationId: string | undefined;
  let sessionId: string | undefined;
  let customerId: string | undefined;

  try {
    organizationId = authResult.organizationId;
    const body: CreateSessionRequest = await request.json();

    // Log verification session creation attempt
    await Logger.logActivity({
      organizationId,
      actorType: 'api_key',
      action: 'create',
      resourceType: 'verification_session',
      eventType: 'verification_session_creation_started',
      eventCategory: 'verification',
      severity: 'info',
      title: 'Verification Session Creation Started (API v1)',
      description: 'API client starting verification session creation',
      context: {
        hasConfigurationId: !!body.configuration_id,
        hasUserData: !!body.user_data,
        hasExternalId: !!body.external_id,
        hasWebhookUrl: !!body.webhook_url,
        hasRedirectUrl: !!body.redirect_url,
        redirect: body.redirect || false,
        organizationId,
        apiVersion: 'v1'
      },
      ...Logger.getRequestInfo(request),
      status: 'started'
    });

    // Validate required fields
    if (!body.redirect && body.redirect !== false) {
      statusCode = 400;
      error = 'Redirect field is required';

      await Logger.logError({
        organizationId,
        errorType: 'validation_error',
        errorMessage: error,
        component: 'verification_api_v1',
        operation: 'create_verification_session',
        inputData: { hasRedirect: body.redirect !== undefined },
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json(
        { 
          error: 'Validation failed',
          message: error
        },
        { status: statusCode }
      );
    }

    if (!body.user_data) {
      statusCode = 400;
      error = 'User data is required';

      await Logger.logError({
        organizationId,
        errorType: 'validation_error',
        errorMessage: error,
        component: 'verification_api_v1',
        operation: 'create_verification_session',
        inputData: { hasUserData: !!body.user_data },
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json(
        { 
          error: 'Validation failed',
          message: error
        },
        { status: statusCode }
      );
    }

    // Validate configuration_id is required
    if (!body.configuration_id) {
      statusCode = 400;
      error = 'Configuration ID is required';
        
      await Logger.logError({
          organizationId,
        errorType: 'validation_error',
        errorMessage: error,
        component: 'verification_api_v1',
        operation: 'create_verification_session',
        inputData: { hasConfigurationId: !!body.configuration_id },
          ...Logger.getRequestInfo(request)
        });

      return NextResponse.json(
        { 
          error: 'Validation failed',
          message: error
        },
        { status: statusCode }
      );
    }

    // Validate webhook_url is required
    if (!body.webhook_url) {
      statusCode = 400;
      error = 'Webhook URL is required';

      await Logger.logError({
        organizationId,
        errorType: 'validation_error',
        errorMessage: error,
        component: 'verification_api_v1',
        operation: 'create_verification_session',
        inputData: { hasWebhookUrl: !!body.webhook_url },
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json(
        { 
          error: 'Validation failed',
          message: error
        },
        { status: statusCode }
      );
    }

    // Validate user data fields
    const requiredUserFields = ['first_name', 'middle_name', 'last_name', 'email', 'phone', 'date_of_birth', 'address'];
    const missingFields = requiredUserFields.filter(field => !body.user_data[field as keyof typeof body.user_data]);

    if (missingFields.length > 0) {
      statusCode = 400;
      error = `Missing required user data fields: ${missingFields.join(', ')}`;

      await Logger.logError({
          organizationId,
        errorType: 'validation_error',
        errorMessage: error,
        component: 'verification_api_v1',
        operation: 'create_verification_session',
        inputData: { 
          missingFields,
          providedFields: Object.keys(body.user_data || {})
          },
          ...Logger.getRequestInfo(request)
        });

      return NextResponse.json(
        { 
          error: 'Invalid request',
          message: error
        },
        { status: statusCode }
      );
    }

    // Use the provided configuration_id (validation ensures it exists)
    const configurationId = body.configuration_id;

    // Verify configuration belongs to organization
    const { data: config, error: configError } = await supabase
      .from('verification_configurations')
      .select('id, verification_steps, session_timeout_minutes, public_url')
      .eq('id', configurationId)
      .eq('organization_id', organizationId)
      .single();

    if (configError || !config) {
      statusCode = 404;
      error = 'The specified configuration does not exist or does not belong to your organization';

      await Logger.logSecurity({
        organizationId,
        eventType: 'unauthorized_access_attempt',
        eventSubtype: 'invalid_configuration_access',
        severity: 'medium',
        description: 'Attempt to access configuration not belonging to organization',
        details: { 
          configurationId,
          organizationId,
          configError: configError?.message
        },
        riskScore: 5,
        riskFactors: 'Cross-organization configuration access attempt',
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json(
        { 
          error: 'Configuration not found',
          message: error
        },
        { status: statusCode }
      );
    }

    // Handle customer creation or update if user data provided
    if (body.user_data) {
      // Construct full name from parts
      const nameParts = [
        body.user_data.first_name,
        body.user_data.middle_name,
        body.user_data.last_name
      ].filter(Boolean); // Remove empty/undefined parts
      
      const fullName = nameParts.length > 0 ? nameParts.join(' ') : 'Unknown Customer';
      
      // Check if customer already exists by email
      const { data: existingCustomers } = await supabase
        .from('customers')
        .select('id, email')
        .eq('organization_id', organizationId)
        .eq('email', body.user_data.email)
        .limit(1);

      const existingCustomer = existingCustomers && existingCustomers.length > 0 ? existingCustomers[0] : null;

      if (existingCustomer) {
        // Update existing customer
        customerId = existingCustomer.id;

        await Logger.logActivity({
          organizationId,
          actorType: 'api_key',
          action: 'update',
          resourceType: 'customer',
          resourceId: customerId,
          eventType: 'customer_update_started',
          eventCategory: 'customer_management',
          severity: 'info',
          title: 'Customer Update Started',
          description: `Updating existing customer record for verification session: ${fullName}`,
          context: {
            fullName,
            email: body.user_data.email,
            phone: body.user_data.phone,
            hasAddress: !!body.user_data.address,
            externalId: body.external_id
          },
          ...Logger.getRequestInfo(request)
        });

        // Update existing customer information and reset verification status
        const { error: updateError } = await supabase
          .from('customers')
          .update({
            external_id: body.external_id,
            full_name: fullName,
            phone: body.user_data.phone,
            date_of_birth: body.user_data.date_of_birth,
            status: 'pending',
            verification_level: 'none',
            avatar_url: null, // Clear old profile picture
            updated_at: new Date().toISOString()
          })
          .eq('id', customerId);

        if (updateError) {
          throw new Error(`Failed to update customer record: ${updateError.message}`);
        }

        // Clear old verification data for fresh start
        console.log('🧹 Clearing old verification data for existing customer:', customerId);
        
        // First check what exists before deletion
        const { data: existingDocs } = await supabase
          .from('customer_documents')
          .select('id, document_type, created_at')
          .eq('customer_id', customerId);
        
        const { data: existingLiveness } = await supabase
          .from('liveness_checks')
          .select('id, check_type, created_at')
          .eq('customer_id', customerId);
          
        console.log('📋 Found existing data to clear:', {
          documents: existingDocs?.length || 0,
          livenessChecks: existingLiveness?.length || 0
        });
        
        // Delete existing documents
        const { error: deleteDocsError, count: docsDeleted } = await supabase
          .from('customer_documents')
          .delete({ count: 'exact' })
          .eq('customer_id', customerId);
        
        if (deleteDocsError) {
          console.warn('❌ Failed to delete old documents:', deleteDocsError);
        } else {
          console.log('✅ Cleared old documents:', docsDeleted, 'deleted');
        }

        // Delete existing liveness checks (CASCADE will delete liveness_check_files)
        const { error: deleteLivenessError, count: livenessDeleted } = await supabase
          .from('liveness_checks')
          .delete({ count: 'exact' })
          .eq('customer_id', customerId);
        
        if (deleteLivenessError) {
          console.warn('❌ Failed to delete old liveness checks:', deleteLivenessError);
        } else {
          console.log('✅ Cleared old liveness checks:', livenessDeleted, 'deleted');
        }
        
        console.log('🎯 Cleanup completed for customer:', customerId);

        // Update or create address if provided
        if (body.user_data.address) {
          const { data: existingAddress } = await supabase
            .from('customer_addresses')
            .select('id')
            .eq('customer_id', customerId)
            .eq('type', 'primary')
            .single();

          if (existingAddress) {
            await supabase
              .from('customer_addresses')
              .update({
                address_line_1: body.user_data.address,
                updated_at: new Date().toISOString()
              })
              .eq('id', existingAddress.id);
          } else {
            await supabase.from('customer_addresses').insert({
              customer_id: customerId,
              address_line_1: body.user_data.address,
              type: 'primary',
              country: 'Nigeria'
            });
          }
        }

        await Logger.logActivity({
          organizationId,
          actorType: 'api_key',
          action: 'update',
          resourceType: 'customer',
          resourceId: customerId,
          resourceName: fullName,
          eventType: 'customer_updated',
          eventCategory: 'customer_management',
          severity: 'info',
          title: 'Customer Updated Successfully',
          description: `Customer record updated: ${fullName}`,
          context: {
            customerId,
            fullName,
            email: body.user_data.email,
            externalId: body.external_id
          },
          ...Logger.getRequestInfo(request)
        });
      } else {
        // Create new customer
      await Logger.logActivity({
        organizationId,
        actorType: 'api_key',
        action: 'create',
        resourceType: 'customer',
        eventType: 'customer_creation_started',
        eventCategory: 'customer_management',
        severity: 'info',
        title: 'Customer Creation Started',
        description: `Creating customer record for verification session: ${fullName}`,
        context: {
          fullName,
          email: body.user_data.email,
          phone: body.user_data.phone,
          hasAddress: !!body.user_data.address,
          externalId: body.external_id
        },
        ...Logger.getRequestInfo(request)
      });

      const { data: customer, error: customerError } = await supabase
        .from('customers')
        .insert({
          organization_id: organizationId,
          external_id: body.external_id,
          full_name: fullName,
          email: body.user_data.email,
          phone: body.user_data.phone,
          date_of_birth: body.user_data.date_of_birth,
          status: 'pending',
          verification_level: 'none'
        })
        .select('id')
        .single();

      if (customerError) {
        throw new Error(`Failed to create customer record: ${customerError.message}`);
      }

      customerId = customer.id;

      await Logger.logActivity({
        organizationId,
        actorType: 'api_key',
        action: 'create',
        resourceType: 'customer',
        resourceId: customerId,
        resourceName: fullName,
        eventType: 'customer_created',
        eventCategory: 'customer_management',
        severity: 'info',
        title: 'Customer Created Successfully',
        description: `Customer record created: ${fullName}`,
        context: {
          customerId,
          fullName,
          email: body.user_data.email,
          externalId: body.external_id
        },
        ...Logger.getRequestInfo(request)
      });

      // Create address if provided
      if (body.user_data.address) {
        await supabase.from('customer_addresses').insert({
          customer_id: customerId,
          address_line_1: body.user_data.address,
            type: 'primary',
            country: 'Nigeria'
        });

        await Logger.logActivity({
          organizationId,
          actorType: 'api_key',
          action: 'create',
          resourceType: 'customer_address',
          resourceId: customerId,
          eventType: 'customer_address_created',
          eventCategory: 'customer_management',
          severity: 'info',
          title: 'Customer Address Created',
          description: 'Customer address record created',
          context: {
            customerId,
            addressType: 'primary',
            country: 'Nigeria'
          },
          ...Logger.getRequestInfo(request)
        });
      }
      }
    }

    // Check for existing session and update it instead of creating duplicates
    // First, get the customer_id we just created/updated
    const { data: existingSessions } = await supabase
      .from('verification_sessions')
      .select(`
        id,
        session_token,
        external_reference,
        status,
        expires_at,
        created_at,
        result_data
      `)
      .eq('customer_id', customerId)
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })
      .limit(1);

    let session;
    const existingSession = existingSessions && existingSessions.length > 0 ? existingSessions[0] : null;

    if (existingSession) {
      // Update existing session instead of creating new one
      // Only preserve metadata and unique_short_id, exclude old verification results
      const updatedResultData = {
        ...body.metadata || {},
        redirect: body.redirect || false,
        user_data: body.user_data,
        // Preserve unique_short_id if it exists
        ...(existingSession.result_data?.unique_short_id ? { unique_short_id: existingSession.result_data.unique_short_id } : {})
      };

      // Update session with new configuration and data
      const { data: updatedSession, error: updateError } = await supabase
        .from('verification_sessions')
        .update({
          configuration_id: configurationId,
          external_reference: body.external_id,
          status: 'initiated',
          completed_at: null,
          result_data: updatedResultData,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingSession.id)
        .select(`
          id,
          session_token,
          external_reference,
          status,
          expires_at,
          created_at,
          result_data
        `)
        .single();

      if (updateError) {
        throw new Error(`Failed to update verification session: ${updateError.message}`);
      }

      session = updatedSession;
      sessionId = session.id;
    
      // Update or create webhook entry for existing session
      const { data: existingWebhook } = await supabase
        .from('session_webhooks')
        .select('id')
        .eq('session_id', sessionId)
        .limit(1);

      if (existingWebhook && existingWebhook.length > 0) {
        // Update existing webhook
        await supabase
          .from('session_webhooks')
          .update({
            webhook_url: body.webhook_url,
            event_type: 'verification_completed',
            payload: null,
            delivery_status: 'pending'
          })
          .eq('session_id', sessionId);
      } else {
        // Create new webhook entry
        await supabase.from('session_webhooks').insert({
          session_id: sessionId,
          webhook_url: body.webhook_url,
          event_type: 'verification_completed',
          payload: null,
          delivery_status: 'pending'
        });
      }

      console.log(`[POST] Updated existing session for email: ${body.user_data.email}`);
    } else {
      // Create new session only if none exists
      const sessionToken = `avs_${generateRandomString(32)}`;
    const timeoutMinutes = config.session_timeout_minutes || 30;
    const expiresAt = new Date(Date.now() + timeoutMinutes * 60 * 1000);

      const { data: newSession, error: sessionError } = await supabase
      .from('verification_sessions')
      .insert({
        organization_id: organizationId,
        customer_id: customerId,
        configuration_id: configurationId,
        external_reference: body.external_id,
        session_token: sessionToken,
        status: 'initiated',
          result_data: { 
            ...body.metadata || {},
            redirect: body.redirect || false,
            user_data: body.user_data
          },
        expires_at: expiresAt.toISOString()
      })
      .select(`
        id,
        session_token,
        external_reference,
        status,
        expires_at,
        created_at,
        result_data
      `)
      .single();

    if (sessionError) {
      throw new Error(`Failed to create verification session: ${sessionError.message}`);
    }

      session = newSession;
    sessionId = session.id;

      console.log(`[POST] Created new session for email: ${body.user_data.email}`);
    }

    // Store webhook URL for later use during completion
    if (body.webhook_url) {
      await supabase.from('session_webhooks').insert({
        session_id: session.id,
        webhook_url: body.webhook_url,
        event_type: 'verification_completed',
        payload: null,
        delivery_status: 'pending'
      });

      await Logger.logActivity({
        organizationId,
        actorType: 'api_key',
        action: 'create',
        resourceType: 'webhook',
        resourceId: sessionId,
        eventType: 'webhook_configured',
        eventCategory: 'integration',
        severity: 'info',
        title: 'Webhook Configured for Session',
        description: 'Webhook URL configured for verification completion',
        context: {
          sessionId,
          webhookUrl: body.webhook_url,
          eventType: 'verification_completed'
        },
        ...Logger.getRequestInfo(request)
      });
    }

    // Create initial session steps based on configuration
    const verificationSteps = config.verification_steps as VerificationSteps;
    const steps = [];

    if (verificationSteps?.user_data_enabled) {
      steps.push({
        session_id: session.id,
        step_type: 'user_data',
        step_name: 'Personal Information',
        is_required: true,
        status: customerId ? 'completed' : 'pending',
        step_order: 1
      });
    }

    if (verificationSteps?.government_data_enabled) {
      steps.push({
        session_id: session.id,
        step_type: 'government_data', 
        step_name: 'Government Documents',
        is_required: true,
        status: 'pending',
        step_order: 2
      });
    }

    if (verificationSteps?.liveness_active_enabled || verificationSteps?.liveness_passive_enabled) {
      steps.push({
        session_id: session.id,
        step_type: 'liveness_check',
        step_name: 'Face Verification',
        is_required: true,
        status: 'pending',
        step_order: 3
      });
    }

    if (steps.length > 0) {
      await supabase.from('session_steps').insert(steps);

      await Logger.logActivity({
        organizationId,
        actorType: 'system',
        action: 'create',
        resourceType: 'session_steps',
        resourceId: sessionId,
        eventType: 'session_steps_created',
        eventCategory: 'verification',
        severity: 'info',
        title: 'Verification Steps Created',
        description: `Created ${steps.length} verification steps for session`,
        context: {
          sessionId,
          stepsCount: steps.length,
          stepTypes: steps.map(s => s.step_type)
        },
        ...Logger.getRequestInfo(request)
      });
    }

    // Generate unique short ID for this session
    const uniqueShortId = generateRandomString(8);
    
    // Generate verification URL with unique short ID
    const verificationUrl = `${process.env.NEXT_PUBLIC_APP_URL}/verify/${uniqueShortId}`;
    
    // Update session with the unique short ID for later lookup
    await supabase
      .from('verification_sessions')
      .update({ 
        result_data: { 
          ...session.result_data,
          unique_short_id: uniqueShortId
        }
      })
      .eq('id', session.id);

    // Update the session object to include the unique_short_id for the response
    session.result_data = {
      ...session.result_data,
      unique_short_id: uniqueShortId
    };

    const durationMs = Date.now() - startTime;

    // Log successful verification session creation
    await Logger.logActivity({
      organizationId,
      actorType: 'api_key',
      action: 'create',
      resourceType: 'verification_session',
      resourceId: sessionId,
      resourceName: `Session ${session.session_token}`,
      eventType: 'verification_session_created',
      eventCategory: 'verification',
      severity: 'info',
      title: 'Verification Session Created Successfully',
      description: 'Verification session created and configured successfully',
      context: {
        sessionId,
        sessionToken: session.session_token,
        configurationId,
        customerId,
        externalReference: body.external_id,
        verificationUrl,
        expiresAt: session.expires_at,
        stepsCount: steps.length,
        hasWebhook: !!body.webhook_url,
        apiVersion: 'v1'
      },
      ...Logger.getRequestInfo(request),
      status: 'completed'
    });

    await Logger.logSecurity({
      organizationId,
      eventType: 'verification_session_created',
      eventSubtype: 'api_session_creation',
      severity: 'low',
      description: 'New verification session created via API',
      details: {
        sessionId,
        sessionToken: session.session_token,
        configurationId,
        customerId,
        externalReference: body.external_id,
        hasWebhook: !!body.webhook_url,
        apiVersion: 'v1'
      },
      riskScore: 2,
      riskFactors: 'New verification session created',
      ...Logger.getRequestInfo(request)
    });

    // Log API access and performance
    await Logger.logApiAccess(
      request,
      '/api/v1/verification/sessions',
      'POST',
      statusCode,
      durationMs,
      organizationId
    );

    // Build response data
    const responseData: Record<string, unknown> = {
        ...session,
        external_id: session.external_reference,
        verification_level: 'none',
        webhook_url: body.webhook_url,
      customer_id: customerId,
      organization_id: organizationId
    };

    // Only include verification_url if redirect is true
    if (body.redirect) {
      responseData.verification_url = verificationUrl;
    }

    // Only include redirect_url if provided
    if (body.redirect_url) {
      responseData.redirect_url = body.redirect_url;
    }

    return NextResponse.json({
      success: true,
      data: responseData
    }, { status: 201 });

  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('Create session error:', err);

    await Logger.logError({
      organizationId,
      errorType: 'verification_session_creation_error',
      errorMessage: error,
      component: 'verification_api_v1',
      operation: 'create_verification_session',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      '/api/v1/verification/sessions',
      'POST',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: 'An error occurred while creating the verification session'
      },
      { status: 500 }
    );
  }
}

// Export the authenticated POST handler
export const POST = createAuthenticatedHandler(postHandler);

function generateRandomString(length: number): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
} 