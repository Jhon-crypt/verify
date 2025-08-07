import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// POST /api/customers/{id}/verification - Create a new verification session
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id: customerId } = params;
    const organizationId = request.headers.get('x-organization-id');
    const body = await request.json();
    const { sessionId, status } = body;

    if (!organizationId) {
      return NextResponse.json(
        { 
          error: 'Organization ID required',
          message: 'Please provide an organization ID in the request headers'
        },
        { status: 400 }
      );
    }

    if (!sessionId) {
      return NextResponse.json(
        { 
          error: 'Session ID required',
          message: 'Please provide a session ID in the request body'
        },
        { status: 400 }
      );
    }

    // Update the existing session
    const { data: session, error: sessionError } = await supabaseAdmin
      .from('verification_sessions')
      .update({
        status: status || 'in_progress',
        updated_at: new Date().toISOString()
      })
      .eq('id', sessionId)
      .eq('customer_id', customerId)
      .eq('organization_id', organizationId)
      .select()
      .single();

    if (sessionError) {
      console.error('Error updating verification session:', sessionError);
      return NextResponse.json(
        { 
          error: 'Failed to update verification session',
          message: sessionError.message
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      session: session
    });

  } catch (error) {
    console.error('Error updating verification session:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'An unknown error occurred'
      },
      { status: 500 }
    );
  }
}

// PATCH /api/customers/{id}/verification - Update verification step
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { stepType, stepData, status = 'completed' } = body;

    // Get customer's active verification session
    const { data: sessions, error: sessionError } = await supabaseAdmin
      .from('verification_sessions')
      .select('id, customer_id, status')
      .eq('customer_id', id)
      .in('status', ['initiated', 'in_progress'])
      .order('created_at', { ascending: false })
      .limit(1);

    if (sessionError || !sessions || sessions.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No active verification session found' },
        { status: 404 }
      );
    }

    const sessionId = sessions[0].id;

    // Update session status to in_progress if it's still in initiated state
    if (sessions[0].status === 'initiated') {
      await supabaseAdmin
        .from('verification_sessions')
        .update({ status: 'in_progress' })
        .eq('id', sessionId);
    }

    // Add verification step
    const { error: stepError } = await supabaseAdmin
      .from('session_steps')
      .insert([{
        session_id: sessionId,
        step_type: stepType,
        step_name: getStepName(stepType),
        status: status,
        input_data: stepData,
        started_at: new Date().toISOString(),
        completed_at: status === 'completed' ? new Date().toISOString() : null
      }]);

    if (stepError) {
      throw new Error(`Failed to create verification step: ${stepError.message}`);
    }

    // Update verification history
    const { error: historyError } = await supabaseAdmin
      .from('customer_verification_history')
      .insert([{
        customer_id: id,
        verification_type: getVerificationType(stepType),
        status: status === 'completed' ? 'passed' : 'pending',
        method: 'automatic',
        result_data: {
          step: stepType,
          sessionId: sessionId,
          stepData: stepData
        }
      }]);

    if (historyError) {
      console.error('Error creating verification history:', historyError);
    }

    // Check if verification is complete
    const { data: steps, error: stepsError } = await supabaseAdmin
      .from('session_steps')
      .select('step_type, status')
      .eq('session_id', sessionId);

    if (stepsError) {
      console.error('Error fetching session steps:', stepsError);
    }

    // Determine if all required steps are completed
    const completedSteps = steps?.filter(step => step.status === 'completed').map(step => step.step_type) || [];
    const hasPersonalInfo = completedSteps.includes('personal_info');
    const hasDocuments = completedSteps.includes('document_upload') || completedSteps.includes('document_verification');
    const hasLiveness = completedSteps.includes('liveness_check') || completedSteps.includes('face_verification');

    let verificationStatus = 'pending';
    let verificationLevel = 'none';

    if (hasPersonalInfo && hasDocuments && hasLiveness) {
      verificationStatus = 'verified';
      verificationLevel = 'enhanced';
    } else if (hasPersonalInfo && hasDocuments) {
      verificationLevel = 'standard';
    } else if (hasPersonalInfo) {
      verificationLevel = 'basic';
    }

    // Update customer status if verification is complete
    if (verificationStatus === 'verified') {
      const { error: customerUpdateError } = await supabaseAdmin
        .from('customers')
        .update({
          status: verificationStatus,
          verification_level: verificationLevel,
          verified_at: new Date().toISOString(),
          overall_score: 0.95 // Default high score for now
        })
        .eq('id', id);

      if (customerUpdateError) {
        console.error('Error updating customer status:', customerUpdateError);
      }

      // Update session status
      const { error: sessionUpdateError } = await supabaseAdmin
        .from('verification_sessions')
        .update({
          status: 'passed',
          completed_at: new Date().toISOString(),
          overall_score: 0.95
        })
        .eq('id', sessionId);

      if (sessionUpdateError) {
        console.error('Error updating session status:', sessionUpdateError);
      }
    }

    return NextResponse.json({
      success: true,
      step: {
        type: stepType,
        status: status,
        completed: status === 'completed'
      },
      verification: {
        status: verificationStatus,
        level: verificationLevel,
        completedSteps: completedSteps
      },
      message: `${getStepName(stepType)} ${status === 'completed' ? 'completed' : 'updated'} successfully`
    });

  } catch (error) {
    console.error('Error updating verification:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to update verification',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

function getStepName(stepType: string): string {
  switch (stepType) {
    case 'personal_info': return 'Personal Information Collection';
    case 'document_upload': return 'Document Upload';
    case 'document_verification': return 'Document Verification';
    case 'liveness_check': return 'Liveness Detection';
    case 'face_verification': return 'Face Verification';
    default: return stepType;
  }
}

function getVerificationType(stepType: string): string {
  switch (stepType) {
    case 'personal_info': return 'identity';
    case 'document_upload':
    case 'document_verification': return 'document';
    case 'liveness_check':
    case 'face_verification': return 'liveness';
    default: return 'identity';
  }
} 