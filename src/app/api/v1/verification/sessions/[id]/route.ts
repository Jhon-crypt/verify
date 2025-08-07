import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createAuthenticatedHandler } from '../../../middleware/auth';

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

// GET /api/v1/verification/sessions/{id} - Get detailed session information
async function getHandler(
  request: NextRequest,
  context: HandlerContext,
  authResult: AuthResult
) {
  try {
    const organizationId = authResult.organizationId;
    const { id: sessionId } = await context.params;

    // Verify session exists and belongs to organization
    const { data: sessionCheck } = await supabase
      .from('verification_sessions')
      .select('organization_id')
      .eq('id', sessionId)
      .single();

    if (!sessionCheck) {
      return NextResponse.json(
        { error: 'Session not found', message: 'The specified verification session does not exist' },
        { status: 404 }
      );
    }

    if (sessionCheck.organization_id !== organizationId) {
      return NextResponse.json(
        { error: 'Session not found', message: 'The specified verification session does not belong to your organization' },
        { status: 404 }
      );
    }

    // Get detailed session data with relationships
    const { data: session, error } = await supabase
      .from('verification_sessions')
      .select(`
        *,
        customers(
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
          customer_addresses(
            address_line_1,
            address_line_2,
            city,
            state_province,
            postal_code,
            country
          )
        ),
        customer_documents(
          id,
          document_type,
          document_number,
          status,
          front_image_url,
          extracted_data,
          verification_score,
          created_at
        ),
        session_steps(
          id,
          step_type,
          step_name,
          status,
          score,
          completed_at,
          created_at
        ),
        liveness_checks(
          id,
          check_type,
          status,
          confidence_score,
          liveness_score,
          created_at
        ),
        face_matches(
          id,
          match_type,
          status,
          confidence_score,
          similarity_score,
          analysis_results,
          created_at
        )
      `)
      .eq('id', sessionId)
      .eq('organization_id', organizationId)
      .single();

    if (error || !session) {
      console.error('[ERROR] Session query failed:', error);
      return NextResponse.json(
        { 
          error: 'Session not found',
          message: 'The specified verification session does not exist or does not belong to your organization'
        },
        { status: 404 }
      );
    }

    // Process customer data
    const customer = Array.isArray(session.customers) ? session.customers[0] : session.customers;
    const address = customer?.customer_addresses?.[0];

    // Group documents by type
    const documents = session.customer_documents || [];
    const documentsByType = {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      bvn: documents.find((doc: any) => doc.document_type === 'bvn') || null,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      nin: documents.find((doc: any) => doc.document_type === 'nin') || null,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      passport: documents.find((doc: any) => doc.document_type === 'passport') || null,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      drivers_license: documents.find((doc: any) => doc.document_type === 'drivers_license') || null
    };

    // Calculate progress
    const steps = session.session_steps || [];
    const totalSteps = steps.length;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const completedSteps = steps.filter((step: any) => step.status === 'completed').length;
    const progressPercentage = totalSteps > 0 ? Math.round((completedSteps / totalSteps) * 100) : 0;

    // Determine next step
    const nextStep = steps
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .filter((step: any) => step.status === 'pending')
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .sort((a: any, b: any) => a.step_order - b.step_order)[0];

    // Build comprehensive response
    const sessionData = {
      id: session.id,
      external_id: session.external_reference,
      session_token: session.session_token,
      status: session.status,
      verification_level: session.verification_level,
      overall_score: session.overall_score,
      webhook_url: session.webhook_url,
      redirect_url: session.redirect_url,
      expires_at: session.expires_at,
      completed_at: session.completed_at,
      created_at: session.created_at,
      updated_at: session.updated_at,
      metadata: session.metadata,
      
      progress: {
        percentage: progressPercentage,
        completed_steps: completedSteps,
        total_steps: totalSteps,
        next_step: nextStep ? {
          type: nextStep.step_type,
          name: nextStep.step_name
        } : null
      },

      customer: customer ? {
        id: customer.id,
        full_name: customer.full_name,
        email: customer.email,
        phone: customer.phone,
        date_of_birth: customer.date_of_birth,
        nationality: customer.nationality,
        avatar_url: customer.avatar_url,
        status: customer.status,
        overall_score: customer.overall_score,
        verification_level: customer.verification_level,
        address: address ? {
          address_line_1: address.address_line_1,
          address_line_2: address.address_line_2,
          city: address.city,
          state_province: address.state_province,
          postal_code: address.postal_code,
          country: address.country
        } : null
      } : null,

      government_data: {
        bvn: documentsByType.bvn ? {
          document_id: documentsByType.bvn.id,
          document_number: documentsByType.bvn.document_number,
          status: documentsByType.bvn.status,
          extracted_data: documentsByType.bvn.extracted_data,
          verification_score: documentsByType.bvn.verification_score,
          submitted_at: documentsByType.bvn.created_at
        } : null,
        nin: documentsByType.nin ? {
          document_id: documentsByType.nin.id,
          document_number: documentsByType.nin.document_number,
          status: documentsByType.nin.status,
          file_url: documentsByType.nin.front_image_url,
          extracted_data: documentsByType.nin.extracted_data,
          verification_score: documentsByType.nin.verification_score,
          submitted_at: documentsByType.nin.created_at
        } : null,
        passport: documentsByType.passport ? {
          document_id: documentsByType.passport.id,
          document_number: documentsByType.passport.document_number,
          status: documentsByType.passport.status,
          file_url: documentsByType.passport.front_image_url,
          extracted_data: documentsByType.passport.extracted_data,
          verification_score: documentsByType.passport.verification_score,
          submitted_at: documentsByType.passport.created_at
        } : null,
        drivers_license: documentsByType.drivers_license ? {
          document_id: documentsByType.drivers_license.id,
          document_number: documentsByType.drivers_license.document_number,
          status: documentsByType.drivers_license.status,
          file_url: documentsByType.drivers_license.front_image_url,
          extracted_data: documentsByType.drivers_license.extracted_data,
          verification_score: documentsByType.drivers_license.verification_score,
          submitted_at: documentsByType.drivers_license.created_at
        } : null
      },

      verification_methods: {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        liveness_checks: (session.liveness_checks || []).map((check: any) => ({
          id: check.id,
          type: check.liveness_type,
          status: check.status,
          confidence_score: check.confidence_score,
          result: check.result,
          completed_at: check.created_at
        })),
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        face_matches: (session.face_matches || []).map((match: any) => ({
          id: match.id,
          type: match.match_type,
          status: match.status,
          confidence_score: match.confidence_score,
          similarity_score: match.similarity_score,
          result: match.result,
          completed_at: match.created_at
        }))
      },

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      steps: steps.map((step: any) => ({
        id: step.id,
        type: step.step_type,
        name: step.step_name,
        status: step.status,
        order: step.step_order,
        completed_at: step.completed_at,
        created_at: step.created_at
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
      })).sort((a: any, b: any) => a.order - b.order)
    };

    return NextResponse.json({
      success: true,
      data: sessionData
    });

  } catch (error) {
    console.error('Get session error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: 'An error occurred while retrieving the session'
      },
      { status: 500 }
    );
  }
}

// PATCH /api/v1/verification/sessions/{id} - Update session metadata or status
async function patchHandler(
  request: NextRequest,
  context: HandlerContext,
  authResult: AuthResult
) {
  try {
    const organizationId = authResult.organizationId;
    const { id: sessionId } = await context.params;
    const body = await request.json();

    // Validate session exists and belongs to organization
    const { data: session, error: sessionError } = await supabase
      .from('verification_sessions')
      .select('id, status')
      .eq('id', sessionId)
      .eq('organization_id', organizationId)
      .single();

    if (sessionError || !session) {
      return NextResponse.json(
        { 
          error: 'Session not found',
          message: 'The specified verification session does not exist or does not belong to your organization'
        },
        { status: 404 }
      );
    }

    // Prepare update data
    const updateData: Record<string, unknown> = {};

    if (body.metadata !== undefined) {
      updateData.metadata = body.metadata;
    }

    if (body.webhook_url !== undefined) {
      updateData.webhook_url = body.webhook_url;
    }

    if (body.redirect_url !== undefined) {
      updateData.redirect_url = body.redirect_url;
    }

    // Only allow status updates in certain cases
    if (body.status && body.status === 'cancelled' && session.status !== 'completed') {
      updateData.status = 'cancelled';
      updateData.completed_at = new Date().toISOString();
    }

    if (Object.keys(updateData).length === 0) {
      return NextResponse.json(
        { 
          error: 'No updates provided',
          message: 'At least one field must be provided for update'
        },
        { status: 400 }
      );
    }

    updateData.updated_at = new Date().toISOString();

    // Update session
    const { data: updatedSession, error: updateError } = await supabase
      .from('verification_sessions')
      .update(updateData)
      .eq('id', sessionId)
      .select('id, status, metadata, webhook_url, redirect_url, updated_at')
      .single();

    if (updateError) {
      console.error('Error updating session:', updateError);
      return NextResponse.json(
        { 
          error: 'Update failed',
          message: 'Failed to update verification session'
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      data: updatedSession
    });

  } catch (error) {
    console.error('Update session error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: 'An error occurred while updating the session'
      },
      { status: 500 }
    );
  }
} 

// Export authenticated handlers
export const GET = createAuthenticatedHandler(getHandler);
export const PATCH = createAuthenticatedHandler(patchHandler); 