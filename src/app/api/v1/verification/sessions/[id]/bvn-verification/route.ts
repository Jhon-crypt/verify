import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { createAuthenticatedHandler } from '../../../../middleware/auth';

interface HandlerContext {
  params: Promise<{ [key: string]: string | string[] }>;
}

interface AuthResult {
  isValid: boolean;
  organizationId?: string;
  apiKeyId?: string;
  error?: string;
}

interface ValidationResult {
  session: {
    id: string;
    customer_id: string;
    organization_id: string;
    status: string;
  };
}

interface ValidationError {
  error: string;
  message: string;
  status: number;
}

const allowedMethods = ['POST'];

// Helper function to validate session
async function validateSession(sessionId: string, organizationId: string): Promise<ValidationResult | ValidationError> {

  const { data: session, error: sessionError } = await supabaseAdmin
    .from('verification_sessions')
    .select('id, customer_id, organization_id, status')
    .eq('id', sessionId)
    .eq('organization_id', organizationId)
    .single();

  if (sessionError || !session) {
    return {
      error: 'Session not found',
      message: 'Invalid session ID or session does not belong to your organization',
      status: 404
    };
  }

  return { session };
}

// Helper function for unsupported methods
function handleUnsupportedMethod() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405, headers: { Allow: allowedMethods.join(', ') } }
  );
}

// GET handler (not allowed)
export async function GET() {
  return handleUnsupportedMethod();
}

// PUT handler (not allowed)
export async function PUT() {
  return handleUnsupportedMethod();
}

// DELETE handler (not allowed)
export async function DELETE() {
  return handleUnsupportedMethod();
}

// PATCH handler (not allowed)
export async function PATCH() {
  return handleUnsupportedMethod();
}

// POST handler for BVN verification
async function postHandler(
  request: NextRequest,
  context: HandlerContext,
  authResult: AuthResult
) {
  try {
    const params = await context.params;
    const sessionId = Array.isArray(params.id) ? params.id[0] : params.id;
    const organizationId = authResult.organizationId!;
    
    console.log('=== BVN Verification V1 API Started ===');
    console.log('Session ID:', sessionId);
    console.log('Organization ID:', organizationId);

    // Validate session
    const validation = await validateSession(sessionId, organizationId);
    if ('error' in validation) {
      console.error('Session validation failed:', validation);
      return NextResponse.json({ 
        success: false,
        error: validation.error, 
        message: validation.message 
      }, { status: validation.status });
    }

    const { session } = validation;

    // Check if session has a configuration
    const { data: sessionConfig } = await supabaseAdmin
      .from('verification_sessions')
      .select('configuration_id')
      .eq('id', sessionId)
      .single();

    if (!sessionConfig?.configuration_id) {
      return NextResponse.json({
        success: false,
        error: 'Configuration required',
        message: 'This session requires a verification configuration for BVN verification'
      }, { status: 400 });
    }

    // Load the configuration
    const { data: configuration, error: configError } = await supabaseAdmin
      .from('verification_configurations')
      .select('verification_steps')
      .eq('id', sessionConfig.configuration_id)
      .single();

    if (configError || !configuration) {
      return NextResponse.json({
        success: false,
        error: 'Configuration not found',
        message: 'Unable to load verification configuration'
      }, { status: 404 });
    }

    // Check if BVN verification is enabled in configuration
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let verificationSteps = configuration.verification_steps as any;
    
    // Parse JSON string if needed
    if (typeof verificationSteps === 'string') {
      try {
        verificationSteps = JSON.parse(verificationSteps);
      } catch (error) {
        console.error('Failed to parse verification_steps JSON:', error);
        return NextResponse.json({
          success: false,
          error: 'Configuration error',
          message: 'Invalid configuration format'
        }, { status: 500 });
      }
    }
    
    const bvnEnabled = verificationSteps?.government_data_fields?.bvn === true;

    if (!bvnEnabled) {
      return NextResponse.json({
        success: false,
        error: 'BVN verification not enabled',
        message: 'BVN verification is not enabled for this verification configuration'
      }, { status: 400 });
    }

    // Get request body
    const body = await request.json();
    const { bvn } = body;

    console.log('Request data:', { bvn: bvn?.slice(0, 3) + 'xxxxxxxx' });

    // Validate BVN format
    if (!bvn || !/^\d{11}$/.test(bvn)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid BVN format',
        message: 'BVN must be exactly 11 digits'
      }, { status: 400 });
    }

    // Check if Dojah API credentials are configured
    const dojahAppId = process.env.DOJAH_APP_ID;
    const dojahApiKey = process.env.DOJAH_API_KEY;
    const dojahBaseUrl = process.env.DOJAH_BASE_URL || 'https://sandbox.dojah.io';

    if (!dojahAppId || !dojahApiKey) {
      console.error('Dojah API credentials not configured');
      return NextResponse.json({
        success: false,
        error: 'Service configuration error',
        message: 'BVN verification service is not properly configured'
      }, { status: 500 });
    }

    console.log('🔄 Calling Dojah API for BVN lookup...');

    // Call Dojah API for BVN lookup
    const dojahResponse = await fetch(`${dojahBaseUrl}/api/v1/kyc/bvn/full?bvn=${bvn}`, {
      method: 'GET',
      headers: {
        'AppId': dojahAppId,
        'Authorization': dojahApiKey,
        'Content-Type': 'application/json'
      }
    });

    const dojahData = await dojahResponse.json();

    if (!dojahResponse.ok) {
      console.error('Dojah API error:', dojahData);
      return NextResponse.json({
        success: false,
        error: 'BVN verification failed',
        message: dojahData.error || 'BVN not found or invalid',
        details: dojahData
      }, { status: 400 });
    }

    console.log('✅ Dojah API response received');

    // Extract BVN data from Dojah response
    const bvnData = dojahData.entity;
    if (!bvnData) {
      return NextResponse.json({
        success: false,
        error: 'BVN verification failed',
        message: 'No data returned for the provided BVN'
      }, { status: 400 });
    }

    // Check if BVN document already exists for this customer
    const { data: existingBvn } = await supabaseAdmin
      .from('customer_documents')
      .select('id')
      .eq('customer_id', session.customer_id)
      .eq('document_type', 'bvn')
      .single();

    if (existingBvn) {
      // Update existing BVN document
      const { error: updateError } = await supabaseAdmin
        .from('customer_documents')
        .update({
          document_number: bvn,
          status: 'verified',
          verification_method: 'dojah_api',
          verification_score: 1.0,
          extracted_data: {
            bvn: bvnData.bvn,
            first_name: bvnData.first_name,
            last_name: bvnData.last_name,
            middle_name: bvnData.middle_name,
            gender: bvnData.gender,
            date_of_birth: bvnData.date_of_birth,
            phone_number1: bvnData.phone_number1,
            phone_number2: bvnData.phone_number2,
            verification_provider: 'dojah',
            verification_timestamp: new Date().toISOString()
          },
          processed_at: new Date().toISOString(),
          verified_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', existingBvn.id);

      if (updateError) {
        console.error('❌ Database error updating BVN document:', updateError);
        return NextResponse.json({
          success: false,
          error: 'Failed to update BVN data',
          message: 'BVN was verified but could not be updated in database',
          details: updateError.message
        }, { status: 500 });
      }
    } else {
      console.log('🔄 Saving new BVN document data...');

      // Save BVN verification result to database
      const documentData = {
        customer_id: session.customer_id,
        session_id: sessionId,
        document_type: 'bvn',
        document_category: 'identity',
        document_country: 'NG',
        status: 'verified',
        document_number: bvn,
        verification_method: 'dojah_api',
        verification_score: 1.0,
        extracted_data: {
          bvn: bvnData.bvn,
          first_name: bvnData.first_name,
          last_name: bvnData.last_name,
          middle_name: bvnData.middle_name,
          gender: bvnData.gender,
          date_of_birth: bvnData.date_of_birth,
          phone_number1: bvnData.phone_number1,
          phone_number2: bvnData.phone_number2,
          verification_provider: 'dojah',
          verification_timestamp: new Date().toISOString()
        },
        processed_at: new Date().toISOString(),
        verified_at: new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };

      const { error: dbError } = await supabaseAdmin
        .from('customer_documents')
        .insert(documentData)
        .select('*')
        .single();

      if (dbError) {
        console.error('❌ Database error saving BVN document:', dbError);
        return NextResponse.json({
          success: false,
          error: 'Failed to save BVN data',
          message: 'BVN was verified but could not be saved to database',
          details: dbError.message
        }, { status: 500 });
      }

      console.log('✅ BVN document saved to database successfully');
    }

    // Return successful verification response
    return NextResponse.json({
      success: true,
      data: {
        bvn: bvn,
        verification_status: 'verified',
        bvn_data: {
          bvn: bvnData.bvn,
          first_name: bvnData.first_name,
          last_name: bvnData.last_name,
          middle_name: bvnData.middle_name,
          full_name: [bvnData.first_name, bvnData.middle_name, bvnData.last_name]
            .filter(Boolean)
            .join(' '),
          gender: bvnData.gender,
          date_of_birth: bvnData.date_of_birth,
          phone_number: bvnData.phone_number1,
          phone_number_alt: bvnData.phone_number2
        },
        verified_at: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ BVN verification V1 API error:', error);
    return NextResponse.json({
      success: false,
      error: 'BVN verification failed',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    }, { status: 500 });
  }
}

// Export authenticated handler
export const POST = createAuthenticatedHandler(postHandler); 