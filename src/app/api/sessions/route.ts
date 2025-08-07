import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import Logger from '@/lib/logger';
import { getUserFromRequest, createUnauthorizedResponse } from '@/lib/auth-utils';
import { generateToken } from '@/lib/utils';

// GET /api/sessions - List verification sessions with pagination and filtering
export async function GET(request: NextRequest) {
  const startTime = Date.now();
  let statusCode = 200;
  let error: string | undefined;
  let organizationId: string | undefined;

  try {
    // Extract user and organization from authentication
    const user = await getUserFromRequest(request);
    if (!user) {
      return createUnauthorizedResponse('Authentication required to access sessions');
    }

    organizationId = user.organizationId;

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const status = searchParams.get('status');
    const method = searchParams.get('method');
    const search = searchParams.get('search');

    // Note: Removed API-level read logging to avoid duplicates with frontend page view logging

    // Build the query with organization filter
    let query = supabaseAdmin
      .from('verification_sessions')
      .select(`
        id,
        session_token,
        external_reference,
        status,
        verification_method,
        document_type,
        document_country,
        liveness_check_status,
        overall_score,
        started_at,
        completed_at,
        expires_at,
        created_at,
        customers!inner(
          id,
          full_name,
          email,
          phone,
          verification_result,
          overall_score
        )
      `)
      .eq('organization_id', organizationId);

    // Apply filters
    if (status) {
      query = query.eq('status', status);
    }

    if (method) {
      query = query.eq('verification_method', method);
    }

    if (search) {
      query = query.or(`
        session_token.ilike.%${search}%,
        external_reference.ilike.%${search}%
      `);
    }

    // Apply pagination and ordering
    const { data: sessions, error: sessionsError } = await query
      .order('created_at', { ascending: false })
      .range((page - 1) * limit, page * limit - 1);

    if (sessionsError) {
      throw new Error(`Failed to fetch sessions: ${sessionsError.message}`);
    }

    // Helper function to calculate score when missing
    const calculateScore = (session: any, customer: any) => {
      // First try session overall_score
      if (session.overall_score && session.overall_score > 0) {
        return session.overall_score;
      }
      
      // Then try customer overall_score
      if (customer?.overall_score && customer.overall_score > 0) {
        return customer.overall_score;
      }
      
      // Calculate from customer verification_result
      if (customer?.verification_result?.overall_score !== undefined && customer?.verification_result?.overall_score !== null) {
        return customer.verification_result.overall_score; // Already in decimal format (0-1)
      }
      
      // Fallback: calculate basic score based on status and liveness
      if (session.status === 'passed') {
        return session.liveness_check_status === 'passed' ? 0.95 : 0.85;
      } else if (session.status === 'failed') {
        return 0.1;
      }
      
      return 0; // Default for pending/in_progress sessions
    };

    // Transform the data to match the frontend interface
    const transformedSessions = sessions?.map(session => {
      const customer = Array.isArray(session.customers) ? session.customers[0] : session.customers;
      const calculatedScore = calculateScore(session, customer);
      
      return {
        id: session.session_token, // Use session_token as the ID for frontend
        sessionId: session.id, // Keep the UUID for internal references
        customerName: customer?.full_name || 'Unknown Customer',
        emailOrUserId: customer?.email || '',
        status: session.status,
        method: session.verification_method || 'Unknown',
        timestamp: session.created_at,
        documentType: session.document_type,
        country: session.document_country || 'Unknown',
        livenessCheck: session.liveness_check_status === 'passed' ? 'passed' : 
                       session.liveness_check_status === 'failed' ? 'failed' : 'not_run',
        score: calculatedScore,
        startedAt: session.started_at,
        completedAt: session.completed_at,
        expiresAt: session.expires_at,
        externalReference: session.external_reference,
        customer: {
          id: customer?.id || '',
          name: customer?.full_name || 'Unknown Customer',
          email: customer?.email || '',
          phone: customer?.phone || ''
        }
      };
    }) || [];

    // Get total count for pagination with organization filter
    let countQuery = supabaseAdmin
      .from('verification_sessions')
      .select('id', { count: 'exact', head: true })
      .eq('organization_id', organizationId);

    if (status) {
      countQuery = countQuery.eq('status', status);
    }

    if (method) {
      countQuery = countQuery.eq('verification_method', method);
    }

    if (search) {
      countQuery = countQuery.or(`
        session_token.ilike.%${search}%,
        external_reference.ilike.%${search}%
      `);
    }

    const { count: totalCount, error: countError } = await countQuery;

    if (countError) {
      throw new Error(`Failed to count sessions: ${countError.message}`);
    }

    const durationMs = Date.now() - startTime;

    // Log successful API completion
    await Logger.logApiAccess(
      request,
      '/api/sessions',
      'GET',
      statusCode,
      durationMs,
      organizationId,
      user.userId
    );

    return NextResponse.json({
      success: true,
      sessions: transformedSessions,
      pagination: {
        page,
        limit,
        total: totalCount || 0,
        totalPages: Math.ceil((totalCount || 0) / limit)
      }
    });

  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;

    console.error('Error fetching sessions:', err);

    // Log the error
    await Logger.logApiAccess(
      request,
      '/api/sessions',
      'GET',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch sessions',
        details: error
      },
      { status: 500 }
    );
  }
}

// POST /api/sessions - Create a new verification session
export async function POST(request: NextRequest) {
  const startTime = Date.now();
  let statusCode = 201;
  let error: string | undefined;
  let organizationId: string | undefined;
  let isPublicVerification = false;

  try {
    // Parse request body first to check if this is a public verification
    const body = await request.json();
    const { verification_id, customer_id } = body;

    if (!verification_id || !customer_id) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields: verification_id and customer_id'
      }, { status: 400 });
    }

    // Check if this is a public verification request
    let configQuery = supabaseAdmin
      .from('verification_configurations')
      .select('id, organization_id, status')
      .eq('status', 'published');

    // Try UUID first
    if (verification_id.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i)) {
      configQuery = configQuery.eq('id', verification_id);
    } else {
      // If not UUID, assume it's a public URL
      configQuery = configQuery.like('public_url', `%${verification_id}%`);
    }

    const { data: config, error: configError } = await configQuery.single();

    if (configError) {
      console.error('Error checking verification configuration:', configError);
      return NextResponse.json({
        success: false,
        error: 'Invalid verification configuration'
      }, { status: 400 });
    }

    // Set organization ID from configuration
    organizationId = config.organization_id;
    isPublicVerification = true;

    // Verify customer belongs to this organization
    const { data: customer, error: customerError } = await supabaseAdmin
      .from('customers')
      .select('id')
      .eq('id', customer_id)
      .eq('organization_id', organizationId)
      .single();

    if (customerError || !customer) {
      console.error('Error verifying customer:', customerError);
      return NextResponse.json({
        success: false,
        error: 'Invalid customer ID'
      }, { status: 400 });
    }

    // Check for existing session first to prevent duplicates
    const { data: existingSessions } = await supabaseAdmin
      .from('verification_sessions')
      .select('*')
      .eq('customer_id', customer_id)
      .eq('organization_id', organizationId)
      .eq('configuration_id', config.id)
      .order('created_at', { ascending: false })
      .limit(1);

    let session;
    if (existingSessions && existingSessions.length > 0) {
      // Reset existing session to initiated status
      const { error: resetError } = await supabaseAdmin
        .from('verification_sessions')
        .update({
          status: 'initiated',
          completed_at: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingSessions[0].id);

      if (resetError) {
        throw new Error(`Failed to reset session: ${resetError.message}`);
      }

      // Clear old verification data for fresh start
      console.log('🧹 Clearing old verification data for existing session customer:', customer_id);
      
      // First check what exists before deletion
      const { data: existingDocs } = await supabaseAdmin
        .from('customer_documents')
        .select('id, document_type, created_at')
        .eq('customer_id', customer_id);
      
      const { data: existingLiveness } = await supabaseAdmin
        .from('liveness_checks')
        .select('id, check_type, created_at')
        .eq('customer_id', customer_id);
        
      console.log('📋 Found existing data to clear:', {
        documents: existingDocs?.length || 0,
        livenessChecks: existingLiveness?.length || 0
      });

      // Clear customer avatar_url first
      const { error: avatarError } = await supabaseAdmin
        .from('customers')
        .update({ 
          avatar_url: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', customer_id);

      if (avatarError) {
        console.warn('❌ Failed to clear avatar:', avatarError);
      } else {
        console.log('✅ Cleared customer avatar');
      }
      
      // Delete existing documents for this customer
      const { error: deleteDocsError, count: docsDeleted } = await supabaseAdmin
        .from('customer_documents')
        .delete({ count: 'exact' })
        .eq('customer_id', customer_id);
      
      if (deleteDocsError) {
        console.warn('❌ Failed to delete old documents:', deleteDocsError);
      } else {
        console.log('✅ Cleared old documents:', docsDeleted, 'deleted');
      }

      // Delete existing liveness checks for this customer (CASCADE will delete liveness_check_files)
      const { error: deleteLivenessError, count: livenessDeleted } = await supabaseAdmin
        .from('liveness_checks')
        .delete({ count: 'exact' })
        .eq('customer_id', customer_id);
      
      if (deleteLivenessError) {
        console.warn('❌ Failed to delete old liveness checks:', deleteLivenessError);
      } else {
        console.log('✅ Cleared old liveness checks:', livenessDeleted, 'deleted');
      }
      
      console.log('🎯 Cleanup completed for customer:', customer_id);

      // Return updated session
      session = {
        ...existingSessions[0],
        status: 'initiated',
        completed_at: null
      };
    } else {
    // Generate a unique session token
    const sessionToken = generateToken();

    // Create the session record
      const { data: newSession, error: createError } = await supabaseAdmin
      .from('verification_sessions')
      .insert({
        organization_id: organizationId,
        customer_id: customer_id,
        configuration_id: config.id,
        session_token: sessionToken,
        status: 'initiated',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours expiry
      })
      .select()
      .single();

    if (createError) {
      throw new Error(`Failed to create session: ${createError.message}`);
      }

      session = newSession;
    }

    // Log session creation
    await Logger.logActivity({
      organizationId,
      actorType: isPublicVerification ? 'system' : 'user',
      action: 'create',
      resourceType: 'verification_session',
      eventType: 'session_created',
      eventCategory: 'verification',
      title: 'Verification Session Created',
      description: `Created new verification session for customer ${customer_id}`,
      context: {
        sessionId: session.id,
        sessionToken,
        customerId: customer_id,
        configurationId: config.id,
        organizationId,
        isPublicVerification
      },
      ...Logger.getRequestInfo(request)
    });

    const durationMs = Date.now() - startTime;

    // Log successful API completion
    await Logger.logApiAccess(
      request,
      '/api/sessions',
      'POST',
      statusCode,
      durationMs,
      organizationId
    );

    return NextResponse.json({
      success: true,
      sessionId: session.id,
      sessionToken
    });

  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;

    console.error('Error creating session:', err);

    // Log the error
    await Logger.logApiAccess(
      request,
      '/api/sessions',
      'POST',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json({
      success: false,
      error: error
    }, { status: statusCode });
  }
} 