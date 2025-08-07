import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// POST /api/verify/bvn - Verify BVN using Dojah API
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { bvn, sessionId } = body;

    console.log('=== BVN Verification Started ===');
    console.log('Request data:', { bvn: bvn?.slice(0, 3) + 'xxxxxxxx', sessionId });

    // Validate input
    if (!bvn || !/^\d{11}$/.test(bvn)) {
      return NextResponse.json(
        { 
          error: 'Invalid BVN',
          message: 'BVN must be exactly 11 digits'
        },
        { status: 400 }
      );
    }

    if (!sessionId) {
      return NextResponse.json(
        { 
          error: 'Required parameters missing',
          message: 'Session ID is required for BVN verification'
        },
        { status: 400 }
      );
    }

    // Get session and customer ID from the session
    const { data: session, error: sessionError } = await supabaseAdmin
      .from('verification_sessions')
      .select('organization_id, customer_id')
      .eq('id', sessionId)
      .single();

    if (sessionError || !session) {
      console.error('Error fetching session:', sessionError);
      return NextResponse.json(
        { 
          error: 'Session not found',
          message: 'Could not find the verification session'
        },
        { status: 404 }
      );
    }

    const customerId = session.customer_id;

    if (!customerId) {
      console.error('No customer ID found in session');
      return NextResponse.json(
        { 
          error: 'Invalid session',
          message: 'No customer associated with this session'
        },
        { status: 400 }
      );
    }

    // First check if customer exists
    const { data: customer, error: customerError } = await supabaseAdmin
      .from('customers')
      .select('id')
      .eq('id', customerId)
      .single();

    if (customerError || !customer) {
      console.error('Customer not found:', customerError);
      return NextResponse.json(
        { 
          error: 'Customer not found',
          message: 'The specified customer does not exist'
        },
        { status: 404 }
      );
    }

    // Check if Dojah API credentials are configured
    const dojahAppId = process.env.DOJAH_APP_ID;
    const dojahApiKey = process.env.DOJAH_API_KEY;
    const dojahBaseUrl = process.env.DOJAH_BASE_URL || 'https://sandbox.dojah.io';

    if (!dojahAppId || !dojahApiKey) {
      console.error('Dojah API credentials not configured');
      return NextResponse.json(
        { 
          error: 'Service configuration error',
          message: 'BVN verification service is not properly configured'
        },
        { status: 500 }
      );
    }

    console.log('🔄 Calling Dojah API for BVN lookup...');

    // Call Dojah API for BVN lookup (basic)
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
      return NextResponse.json(
        { 
          error: 'BVN verification failed',
          message: dojahData.error || 'BVN not found or invalid',
          details: dojahData
        },
        { status: 400 }
      );
    }

    console.log('✅ Dojah API response received');

    // Extract BVN data from Dojah response
    const bvnData = dojahData.entity;
    if (!bvnData) {
      return NextResponse.json(
        { 
          error: 'BVN verification failed',
          message: 'No data returned for the provided BVN'
        },
        { status: 400 }
      );
    }

    // Check if BVN document already exists for this customer
    const { data: existingBvn, error: existingBvnError } = await supabaseAdmin
      .from('customer_documents')
      .select('id')
      .eq('customer_id', customerId)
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
        .eq('id', existingBvn.id)
        .select()
        .single();

      if (updateError) {
        console.error('❌ Database error updating BVN document:', updateError);
      return NextResponse.json(
        { 
            error: 'Failed to update BVN data',
            message: 'BVN was verified but could not be updated in database',
            details: updateError.message
        },
        { status: 500 }
      );
    }
    } else {
      console.log('🔄 Saving new BVN document data...');

    // Save BVN verification result to database
    const documentData = {
      customer_id: customerId,
      session_id: sessionId,
      document_type: 'bvn',
      document_category: 'identity',
      document_country: 'NG',
      status: 'verified',
        document_number: bvn,
      verification_method: 'dojah_api',
      verification_score: 1.0, // High confidence for successful API verification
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

    // Insert BVN document record
    const { data: documentRecord, error: dbError } = await supabaseAdmin
      .from('customer_documents')
      .insert(documentData)
      .select('*')
      .single();

    if (dbError) {
      console.error('❌ Database error saving BVN document:', dbError);
      return NextResponse.json(
        { 
          error: 'Failed to save BVN data',
          message: 'BVN was verified but could not be saved to database',
          details: dbError.message
        },
        { status: 500 }
      );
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
    console.error('❌ BVN verification error:', error);
    return NextResponse.json(
      { 
        error: 'BVN verification failed',
        message: error instanceof Error ? error.message : 'Unknown error occurred'
      },
      { status: 500 }
    );
  }
} 