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

async function validateSession(sessionId: string, organizationId: string): Promise<ValidationResult | ValidationError> {
  const { data: session, error } = await supabaseAdmin
    .from('verification_sessions')
    .select('id, customer_id, organization_id, status')
    .eq('id', sessionId)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    console.error('Session validation error:', error);
    return {
      error: 'Session not found',
      message: 'The specified verification session does not exist or does not belong to your organization',
      status: 404
    };
  }

  if (!session) {
    return {
      error: 'Session not found',
      message: 'The specified verification session does not exist or does not belong to your organization',
      status: 404
    };
  }

  return { session };
}

// POST handler for liveness gesture detection
async function postHandler(
  request: NextRequest,
  context: HandlerContext,
  authResult: AuthResult
) {
  try {
    const params = await context.params;
    const sessionId = Array.isArray(params.id) ? params.id[0] : params.id;
    const organizationId = authResult.organizationId!;
    
    console.log('=== Liveness Check V1 API Started ===');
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
        message: 'This session requires a verification configuration for liveness check'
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

    // Check if liveness gesture is enabled in configuration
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
    
    const livenessEnabled = verificationSteps?.verification_fields?.livenessGesture === true;

    if (!livenessEnabled) {
      return NextResponse.json({
        success: false,
        error: 'Liveness check not enabled',
        message: 'Liveness gesture verification is not enabled for this verification configuration'
      }, { status: 400 });
    }

    // Get form data
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const poseType = formData.get('poseType') as string;

    if (!file) {
      return NextResponse.json({
        success: false,
        error: 'File required',
        message: 'A liveness photo file is required for liveness check verification'
      }, { status: 400 });
    }

    if (!poseType || !['center', 'left', 'right'].includes(poseType)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid pose type',
        message: 'Valid pose types are: center, left, right'
      }, { status: 400 });
    }

    // Validate file type and size
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid file type',
        message: 'Only JPEG and PNG images are allowed'
      }, { status: 400 });
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return NextResponse.json({
        success: false,
        error: 'File too large',
        message: 'File size must be less than 10MB'
      }, { status: 400 });
    }

    console.log('File validation passed:', {
      name: file.name,
      size: file.size,
      type: file.type,
      poseType: poseType
    });

    // Generate unique filename
    const timestamp = Date.now();
    const fileExtension = file.name.split('.').pop();
    const fileName = `${organizationId}/${session.customer_id}/liveness_${poseType}_${timestamp}.${fileExtension}`;

    console.log('Generated filename:', fileName);

    // Convert file to buffer
    const fileBuffer = await file.arrayBuffer();

    console.log('=== Starting Storage Upload ===');
    
    // Upload to Supabase Storage (liveness-checks bucket)
    const { error: uploadError } = await supabaseAdmin.storage
      .from('liveness-checks')
      .upload(fileName, fileBuffer, {
        contentType: file.type,
        cacheControl: '3600',
        upsert: false
      });

    if (uploadError) {
      console.error('Storage upload error:', uploadError);
      return NextResponse.json({
        success: false,
        error: 'Failed to upload file',
        message: 'Unable to upload liveness photo. Please try again.',
        details: uploadError.message
      }, { status: 500 });
    }

    console.log('✅ Storage upload successful');

    // Get public URL for the uploaded file
    const { data: urlData } = supabaseAdmin.storage
      .from('liveness-checks')
      .getPublicUrl(fileName);

    const publicUrl = urlData.publicUrl;
    console.log('File public URL:', publicUrl);

    // Check if there's an existing liveness check for this session
    const { data: existingCheck } = await supabaseAdmin
      .from('liveness_checks')
      .select('id, result')
      .eq('session_id', sessionId)
      .eq('customer_id', session.customer_id)
      .eq('check_type', 'active')
      .eq('detection_method', 'head_movement')
      .single();

    let livenessCheckId;

    if (existingCheck) {
      // Update existing record with new pose image
      const currentResult = existingCheck.result || {};
      const currentImages = currentResult.images || {};
      
      const updatedResult = {
        ...currentResult,
        images: {
          ...currentImages,
          [poseType]: publicUrl
        }
      };

      const { data: updatedCheck, error: updateError } = await supabaseAdmin
        .from('liveness_checks')
        .update({
          status: 'processing',
          result: updatedResult,
          updated_at: new Date().toISOString()
        })
        .eq('id', existingCheck.id)
        .select('id')
        .single();

      if (updateError || !updatedCheck) {
        console.error('Error updating liveness check:', updateError);
        return NextResponse.json({
          success: false,
          error: 'Failed to update verification record',
          message: 'Liveness photo uploaded but verification record update failed'
        }, { status: 500 });
      }

      livenessCheckId = updatedCheck.id;
    } else {
      // Create new record
      const { data: newLivenessCheck, error: createError } = await supabaseAdmin
        .from('liveness_checks')
        .insert({
          session_id: sessionId,
          customer_id: session.customer_id,
          check_type: 'active',
          detection_method: 'head_movement',
          status: 'processing',
          result: {
            images: {
              [poseType]: publicUrl
            }
          },
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select('id')
        .single();

      if (createError || !newLivenessCheck) {
        console.error('Error creating liveness check:', createError);
        return NextResponse.json({
          success: false,
          error: 'Failed to create verification record',
          message: 'Liveness photo uploaded but verification record creation failed'
        }, { status: 500 });
      }

      livenessCheckId = newLivenessCheck.id;
    }

    console.log('✅ Liveness check record processed:', livenessCheckId);

    return NextResponse.json({
      success: true,
      message: 'Liveness photo uploaded and processed successfully',
      data: {
        liveness_check_id: livenessCheckId,
        pose_type: poseType,
        url: publicUrl,
        file_size: file.size,
        file_type: file.type
      }
    });

  } catch (error) {
    console.error('❌ Liveness Check V1 API error:', error);
    return NextResponse.json({
      success: false,
      error: 'Liveness check failed',
      message: 'An unexpected error occurred during liveness verification'
    }, { status: 500 });
  }
}

// Export the POST handler wrapped with authentication
export const POST = createAuthenticatedHandler(postHandler); 