import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string; customerId: string } }
) {
  try {
    const { id: verificationId, customerId } = params;

    // First get the configuration to verify the verification ID
    const { data: configuration, error: configError } = await supabaseAdmin
      .from('verification_configurations')
      .select('id, organization_id')
      .like('public_url', `%${verificationId}%`)
      .eq('status', 'published')
      .single();

    if (configError) {
      console.error('Error fetching configuration:', configError);
      return NextResponse.json(
        {
          error: 'Configuration not found',
          message: 'Invalid verification ID'
        },
        { status: 404 }
      );
    }

    // Get the latest session for this customer and configuration
    const { data: session, error: sessionError } = await supabaseAdmin
      .from('verification_sessions')
      .select('id, status, created_at')
      .eq('customer_id', customerId)
      .eq('configuration_id', configuration.id)
      .eq('organization_id', configuration.organization_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (sessionError) {
      console.error('Error fetching session:', sessionError);
      return NextResponse.json(
        {
          error: 'Session not found',
          message: 'No verification session found for this customer'
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      session_id: session.id,
      status: session.status,
      created_at: session.created_at
    });

  } catch (error) {
    console.error('Error in customer session lookup:', error);
    return NextResponse.json(
      {
        error: 'Internal server error',
        message: 'An error occurred while looking up the verification session'
      },
      { status: 500 }
    );
  }
} 