import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

interface CustomerAddress {
  address_line_1: string;
  city: string;
  state_province: string;
  country: string;
}

interface Customer {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  nationality: string;
  avatar_url: string;
  status: string;
  overall_score: number;
  verification_level: string;
  created_at: string;
  customer_addresses: CustomerAddress[];
}

interface LivenessCheck {
  id: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface CustomerDocument {
  id: string;
  document_type: string;
  status: string;
  created_at: string;
  updated_at: string;
}

interface SessionData {
  id: string;
  status: string;
  verification_level: string;
  overall_score: number;
  organization_id: string;
  customer_id: string;
  customers: Customer;
  liveness_checks: LivenessCheck[];
  customer_documents: CustomerDocument[];
}

interface VerificationData {
  session_id: string;
  status: string;
  verification_level: string;
  overall_score: number;
  customer: {
    id: string;
    first_name?: string;
    last_name?: string;
    email?: string;
    phone?: string;
    date_of_birth?: string;
    address?: string;
    city?: string;
    state_province?: string;
    country?: string;
    created_at: string;
  } | null;
  verification_methods: {
    email_verification: null;
    phone_verification: null;
    liveness_check: LivenessCheck[];
    face_match: never[];
    documents: CustomerDocument[];
    government_data: never[];
  };
}

interface SessionResponse {
  success: boolean;
  data: VerificationData;
}

interface ErrorResponse {
  error: string;
  message: string;
}

// GET /api/v1/verification/sessions/{id}/verification - Get verification status for session
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse<SessionResponse | ErrorResponse>> {
  try {
    const { id: sessionId } = await params;

    // First verify the session exists and get basic info
    const { data: sessionInfo, error: sessionInfoError } = await supabaseAdmin
      .from('verification_sessions')
      .select('id, session_token, organization_id')
      .eq('id', sessionId)
      .single();

    if (sessionInfoError || !sessionInfo) {
      console.error('Error fetching session info:', sessionInfoError);
      return NextResponse.json(
        {
          error: 'Session not found',
          message: 'The specified verification session does not exist'
        },
        { status: 404 }
      );
    }

    // Now get the full session data
    const { data: session, error: sessionError } = await supabaseAdmin
      .from('verification_sessions')
      .select(`
        id,
        session_token,
        status,
        verification_level,
        overall_score,
        organization_id,
        customer_id,
        customers (
          id,
          full_name,
          email,
          phone,
          date_of_birth,
          nationality,
          avatar_url,
          status,
          overall_score,
          verification_level,
          created_at,
          customer_addresses (
            address_line_1,
            city,
            state_province,
            country
          )
        ),
        liveness_checks (
          id,
          status,
          created_at,
          updated_at
        ),
        customer_documents (
          id,
          document_type,
          status,
          created_at,
          updated_at
        )
      `)
      .eq('id', sessionId)
      .eq('organization_id', sessionInfo.organization_id)
      .single();

    if (sessionError || !session) {
      console.error('Error fetching session details:', sessionError);
      return NextResponse.json(
        {
          error: 'Session not found',
          message: 'The specified verification session does not exist'
        },
        { status: 404 }
      );
    }

    const sessionData = session as unknown as SessionData;
    const customer = sessionData.customers;
    const address = customer?.customer_addresses?.[0];

    const transformedData: VerificationData = {
      session_id: sessionData.id,
      status: sessionData.status,
      verification_level: sessionData.verification_level || 'none',
      overall_score: sessionData.overall_score || 0,
      customer: customer ? {
        id: customer.id,
        first_name: customer.full_name?.split(' ')[0] || '',
        last_name: customer.full_name?.split(' ').slice(1).join(' ') || '',
        email: customer.email || '',
        phone: customer.phone || '',
        date_of_birth: customer.date_of_birth || '',
        address: address?.address_line_1 || '',
        city: address?.city || '',
        state_province: address?.state_province || '',
        country: address?.country || '',
        created_at: customer.created_at
      } : null,
      verification_methods: {
        email_verification: null,
        phone_verification: null,
        liveness_check: sessionData.liveness_checks || [],
        face_match: [],
        documents: sessionData.customer_documents || [],
        government_data: []
      }
    };

    return NextResponse.json({
      success: true,
      data: transformedData
    });

  } catch (error) {
    console.error('Error fetching verification session:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'An error occurred while fetching the verification session'
      },
      { status: 500 }
    );
  }
}

// POST /api/v1/verification/sessions/{id}/verification - Submit verification data
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
): Promise<NextResponse<SessionResponse | ErrorResponse>> {
  try {
    const { id: sessionId } = await params;
    const body = await request.json();

    // First verify the session exists and get basic info
    const { data: sessionInfo, error: sessionInfoError } = await supabaseAdmin
      .from('verification_sessions')
      .select('id, session_token, organization_id, status')
      .eq('id', sessionId)
      .single();

    if (sessionInfoError || !sessionInfo) {
      return NextResponse.json(
        {
          error: 'Session not found',
          message: 'The specified verification session does not exist'
        },
        { status: 404 }
      );
    }

    // Validate the status transition - allow staying in the same status or valid transitions
    if (sessionInfo.status !== body.status && !isValidStatusTransition(sessionInfo.status, body.status)) {
      return NextResponse.json(
        {
          error: 'Invalid status transition',
          message: `Cannot transition from ${sessionInfo.status} to ${body.status}`
        },
        { status: 400 }
      );
    }

    // Update the session status
    const { error: updateError } = await supabaseAdmin
      .from('verification_sessions')
      .update({
        status: body.status,
        ...(isCompletedStatus(body.status) ? { completed_at: new Date().toISOString() } : {}),
        updated_at: new Date().toISOString()
      })
      .eq('id', sessionId)
      .eq('organization_id', sessionInfo.organization_id);

    if (updateError) {
      throw updateError;
    }

    // Get the complete updated session data
    const { data: session, error: sessionError } = await supabaseAdmin
      .from('verification_sessions')
      .select(`
        id,
        status,
        verification_level,
        overall_score,
        organization_id,
        customer_id,
        customers (
          id,
          full_name,
          email,
          phone,
          date_of_birth,
          nationality,
          avatar_url,
          status,
          overall_score,
          verification_level,
          created_at,
          customer_addresses (
            address_line_1,
            city,
            state_province,
            country
          )
        ),
        liveness_checks (
          id,
          status,
          created_at,
          updated_at
        ),
        customer_documents (
          id,
          document_type,
          status,
          created_at,
          updated_at
        )
      `)
      .eq('id', sessionId)
      .eq('organization_id', sessionInfo.organization_id)
      .single();

    if (sessionError || !session) {
      throw sessionError;
    }

    const sessionData = session as unknown as SessionData;
    const customer = sessionData.customers;
    const address = customer?.customer_addresses?.[0];

    const transformedData: VerificationData = {
      session_id: sessionData.id,
      status: sessionData.status,
      verification_level: sessionData.verification_level || 'none',
      overall_score: sessionData.overall_score || 0,
      customer: customer ? {
        id: customer.id,
        first_name: customer.full_name?.split(' ')[0] || '',
        last_name: customer.full_name?.split(' ').slice(1).join(' ') || '',
        email: customer.email || '',
        phone: customer.phone || '',
        date_of_birth: customer.date_of_birth || '',
        address: address?.address_line_1 || '',
        city: address?.city || '',
        state_province: address?.state_province || '',
        country: address?.country || '',
        created_at: customer.created_at
      } : null,
      verification_methods: {
        email_verification: null,
        phone_verification: null,
        liveness_check: sessionData.liveness_checks || [],
        face_match: [],
        documents: sessionData.customer_documents || [],
        government_data: []
      }
    };

    return NextResponse.json({
      success: true,
      data: transformedData
    });

  } catch (err) {
    console.error('Error updating session:', err);
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: err instanceof Error ? err.message : 'An unknown error occurred'
      },
      { status: 500 }
    );
  }
}

// Helper functions
function isValidStatusTransition(currentStatus: string, newStatus: string): boolean {
  const validTransitions: Record<string, string[]> = {
    'initiated': ['in_progress', 'cancelled'],
    'in_progress': ['passed', 'failed', 'cancelled'],
    'passed': ['in_progress'], // Allow going back to in_progress for multi-step verification
    'failed': ['in_progress', 'passed'], // Allow recovery from failed status
    'expired': [],
    'cancelled': []
  };

  return validTransitions[currentStatus]?.includes(newStatus) ?? false;
}

function isCompletedStatus(status: string): boolean {
  return ['passed', 'failed', 'expired', 'cancelled'].includes(status);
} 