import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import Logger from '@/lib/logger';
import { getUserFromRequest, createUnauthorizedResponse } from '@/lib/auth-utils';
import { generateToken } from '@/lib/utils';

export async function POST(request: NextRequest) {
  let statusCode = 201;
  let error: string | undefined;
  let organizationId: string | undefined;
  let customerId: string | undefined;
  let isPublicVerification = false;
  let validatedConfig;

  try {
    const body = await request.json();
    
    // Check if this is a public verification request
    if (body.configurationId && body.organizationId) {
      // Public verification flow - validate the configuration exists and is published
      const { data: config, error: configError } = await supabaseAdmin
        .from('verification_configurations')
        .select('id, organization_id, status, session_timeout_minutes')
        .eq('id', body.configurationId)
        .eq('organization_id', body.organizationId)
        .eq('status', 'published')
        .single();

      if (configError || !config) {
        return NextResponse.json({
          success: false,
          error: 'Invalid or unpublished verification configuration'
        }, { status: 400 });
      }

      validatedConfig = config;
      organizationId = body.organizationId;
      isPublicVerification = true;
    } else {
      // Private/admin flow - require authentication
      const user = await getUserFromRequest(request);
      if (!user) {
        return createUnauthorizedResponse('Authentication required to create customers');
      }
      organizationId = user.organizationId;
    }

    // Log customer creation attempt
    await Logger.logActivity({
      organizationId,
      actorType: 'user',
      action: 'create',
      resourceType: 'customer',
      eventType: 'customer_creation_started',
      eventCategory: 'customer_management',
      severity: 'info',
      title: 'Customer Creation Started',
      description: `Creating new customer record via ${isPublicVerification ? 'public verification' : 'admin interface'}`,
      context: {
        requestData: { ...body, organizationId: organizationId }, // Include org ID for logging
        organizationId,
        isPublicVerification,
        configurationId: body.configurationId
      },
      ...Logger.getRequestInfo(request),
      status: 'started'
    });

    // Extract personal info from the request body
    const personalInfo = body.personalInfo || body;
    
    // Validate required fields
    const requiredFields = ['first_name', 'last_name', 'email'];
    const missingFields = requiredFields.filter(field => !personalInfo[field]);
    
    if (missingFields.length > 0) {
      statusCode = 400;
      error = `Missing required fields: ${missingFields.join(', ')}`;
      
      await Logger.logError({
        organizationId,
        errorType: 'validation_error',
        errorMessage: error,
        component: 'customer_api',
        operation: 'create_customer',
        inputData: { ...personalInfo, isPublicVerification },
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({
        success: false,
        error
      }, { status: statusCode });
    }

    // Check if customer already exists by email
    const { data: existingCustomer, error: lookupError } = await supabaseAdmin
      .from('customers')
      .select('id, email')
      .eq('organization_id', organizationId)
      .eq('email', personalInfo.email)
      .single();

    if (lookupError && lookupError.code !== 'PGRST116') {
      console.error('Error looking up customer:', lookupError);
    }

    // If customer exists, check for active session
    if (existingCustomer) {
      // Update existing customer information
      const { error: updateError } = await supabaseAdmin
        .from('customers')
        .update({
          full_name: `${personalInfo.first_name} ${personalInfo.middle_name ? personalInfo.middle_name + ' ' : ''}${personalInfo.last_name}`.trim(),
          phone: personalInfo.phone || null,
          date_of_birth: personalInfo.date_of_birth || null,
          gender: personalInfo.gender || null,
          nationality: personalInfo.nationality || null,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingCustomer.id)
        .select()
        .single();

      if (updateError) {
        throw new Error(`Failed to update customer: ${updateError.message}`);
      }

      // Update or create address if provided
      if (personalInfo.address) {
        const { data: existingAddress } = await supabaseAdmin
          .from('customer_addresses')
          .select('id')
          .eq('customer_id', existingCustomer.id)
          .eq('type', 'primary')
          .single();

        if (existingAddress) {
          await supabaseAdmin
            .from('customer_addresses')
            .update({
              address_line_1: personalInfo.address,
              updated_at: new Date().toISOString()
            })
            .eq('id', existingAddress.id);
        } else {
          await supabaseAdmin
            .from('customer_addresses')
            .insert({
              customer_id: existingCustomer.id,
              type: 'primary',
              address_line_1: personalInfo.address,
              country: 'Nigeria', // Default country
              is_verified: false,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });
        }
      }

      // Check for active session
      const { data: activeSession, error: sessionError } = await supabaseAdmin
        .from('verification_sessions')
        .select('id, session_token')
        .eq('customer_id', existingCustomer.id)
        .eq('organization_id', organizationId)
        .in('status', ['initiated', 'in_progress'])
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (sessionError && sessionError.code !== 'PGRST116') {
        console.error('Error checking active session:', sessionError);
      }

      // If active session exists, return it
      if (activeSession) {
        return NextResponse.json({
          success: true,
          customerId: existingCustomer.id,
          sessionId: activeSession.id,
          sessionToken: activeSession.session_token
        });
      }

      // If no active session, look for any existing session
      const { data: existingSession, error: existingSessionError } = await supabaseAdmin
        .from('verification_sessions')
        .select('id, session_token')
        .eq('customer_id', existingCustomer.id)
        .eq('organization_id', organizationId)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      if (existingSessionError && existingSessionError.code !== 'PGRST116') {
        console.error('Error checking existing session:', existingSessionError);
      }

      // If any session exists, return it
      if (existingSession) {
        return NextResponse.json({
          success: true,
          customerId: existingCustomer.id,
          sessionId: existingSession.id,
          sessionToken: existingSession.session_token
        });
      }

      // If no session exists at all, create a new one
      const sessionToken = generateToken();
      const { data: newSession, error: createSessionError } = await supabaseAdmin
        .from('verification_sessions')
        .insert({
          organization_id: organizationId,
          customer_id: existingCustomer.id,
          configuration_id: validatedConfig?.id, // Optional for existing customers
          session_token: sessionToken,
          status: 'initiated',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours expiry
        })
        .select()
        .single();

      if (createSessionError) {
        throw new Error(`Failed to create session: ${createSessionError.message}`);
      }

      return NextResponse.json({
        success: true,
        customerId: existingCustomer.id,
        sessionId: newSession.id,
        sessionToken: newSession.session_token
      });
    }

    // For new customers in public verification flow, configuration is required
    if (isPublicVerification && !validatedConfig) {
      throw new Error('Missing configuration for session creation');
    }

    // If customer doesn't exist, create new customer record
    const { data: newCustomer, error: createError } = await supabaseAdmin
      .from('customers')
      .insert({
        organization_id: organizationId,
        email: personalInfo.email,
        phone: personalInfo.phone || null,
        full_name: `${personalInfo.first_name} ${personalInfo.middle_name ? personalInfo.middle_name + ' ' : ''}${personalInfo.last_name}`.trim(),
        date_of_birth: personalInfo.date_of_birth || null,
        gender: personalInfo.gender || null,
        nationality: personalInfo.nationality || null,
        status: 'pending',
        verification_level: 'none',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (createError) {
      throw new Error(`Failed to create customer: ${createError.message}`);
    }

    customerId = newCustomer.id;

    // Handle address if provided
    if (personalInfo.address) {
      // Create new address
      await supabaseAdmin
        .from('customer_addresses')
        .insert({
          customer_id: customerId,
          type: 'primary',
          address_line_1: personalInfo.address,
          country: 'Nigeria', // Default country
          is_verified: false,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
    }

    // Create a new session for the new customer
    const sessionToken = generateToken();
    const { data: session, error: sessionError } = await supabaseAdmin
      .from('verification_sessions')
      .insert({
        organization_id: organizationId,
        customer_id: customerId,
        configuration_id: validatedConfig?.id, // Optional for private/admin flow
        session_token: sessionToken,
        status: 'initiated',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours expiry
      })
      .select()
      .single();

    if (sessionError) {
      throw new Error(`Failed to create session: ${sessionError.message}`);
    }

    // Log successful customer creation
    await Logger.logActivity({
      organizationId,
      actorType: isPublicVerification ? 'system' : 'user',
      action: 'create',
      resourceType: 'customer',
      resourceId: customerId,
      eventType: 'customer_created',
      eventCategory: 'customer_management',
      severity: 'info',
      title: 'Customer Created Successfully',
      description: `Customer record created via ${isPublicVerification ? 'public verification' : 'admin interface'}`,
      context: {
        customerId,
        organizationId,
        isPublicVerification,
        configurationId: body.configurationId
      },
      ...Logger.getRequestInfo(request),
      status: 'completed'
    });

    return NextResponse.json({
      success: true,
      customerId,
      sessionId: session.id,
      sessionToken: session.session_token
    });

  } catch (err) {
    console.error('Error creating customer:', err);
    statusCode = 500;
    const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';

    await Logger.logError({
      organizationId,
      errorType: 'customer_creation_error',
      errorMessage,
      component: 'customer_api',
      operation: 'create_customer',
      ...Logger.getRequestInfo(request)
    });

    return NextResponse.json({
      success: false,
      error: errorMessage
    }, { status: statusCode });
  }
}

export async function GET(request: NextRequest) {
  let organizationId: string | undefined;

  try {
    // Extract user and organization from authentication
    const user = await getUserFromRequest(request);
    if (!user) {
      return createUnauthorizedResponse('Authentication required to access customers');
    }

    organizationId = user.organizationId;

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    // Note: Removed API-level read logging to avoid duplicates with frontend page view logging

    // Get customers with verification session counts - filtered by organization
    const { data: customers, error: customersError } = await supabaseAdmin
      .from('customers')
      .select(`
        id,
        full_name,
        email,
        phone,
        status,
        verification_level,
        overall_score,
        created_at,
        verified_at,
        verification_sessions(count)
      `)
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })
      .range((page - 1) * limit, page * limit - 1);

    if (customersError) {
      throw new Error(`Failed to fetch customers: ${customersError.message}`);
    }

    // Get BVN data for these customers to extract phone numbers
    const customerIds = customers?.map(c => c.id) || [];
    const { data: bvnDocuments } = await supabaseAdmin
      .from('customer_documents')
      .select(`
        customer_id,
        extracted_data
      `)
      .in('customer_id', customerIds)
      .eq('document_type', 'bvn')
      .eq('status', 'verified');

    // Create a map of customer_id to BVN phone number
    const bvnPhoneMap = new Map();
    bvnDocuments?.forEach(doc => {
      const phoneNumber = doc.extracted_data?.phone_number1 || doc.extracted_data?.phone_number;
      if (phoneNumber) {
        bvnPhoneMap.set(doc.customer_id, phoneNumber);
      }
    });

    // Enhance customers with BVN phone numbers
    const enhancedCustomers = customers?.map(customer => ({
      ...customer,
      phone: bvnPhoneMap.get(customer.id) || customer.phone
    }));

    // Get total count for the organization
    const { count: totalCount, error: countError } = await supabaseAdmin
      .from('customers')
      .select('*', { count: 'exact', head: true })
      .eq('organization_id', organizationId);

    if (countError) {
      throw new Error(`Failed to fetch total customer count: ${countError.message}`);
    }

    return NextResponse.json({
      success: true,
      customers: enhancedCustomers,
      pagination: {
        total: totalCount,
        page,
        limit
      }
    }, { status: 200 });

  } catch (err) {
    console.error('Error in customer API:', err);
    const errorMessage = err instanceof Error ? err.message : 'An unknown error occurred';

    await Logger.logError({
      organizationId,
      errorType: 'server_error',
      errorMessage,
      component: 'customer_api',
      operation: 'get_customers',
      ...Logger.getRequestInfo(request)
    });

    return NextResponse.json({
      success: false, 
      error: 'Internal server error'
    }, { status: 500 });
  }
} 