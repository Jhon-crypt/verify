import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    console.log('=== Liveness Upload Started ===');
    
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const poseType = formData.get('poseType') as string;
    const sessionId = formData.get('sessionId') as string;
    const organizationId = formData.get('organizationId') as string;

    console.log('Upload parameters:', {
      fileSize: file?.size,
      poseType,
      sessionId,
      organizationId
    });

    if (!file || !poseType || !sessionId || !organizationId) {
      const missingFields = [];
      if (!file) missingFields.push('file');
      if (!poseType) missingFields.push('poseType');
      if (!sessionId) missingFields.push('sessionId');
      if (!organizationId) missingFields.push('organizationId');

      console.error('Missing required fields:', missingFields);
      return NextResponse.json(
        { 
          error: 'Missing required fields',
          message: `Missing required fields: ${missingFields.join(', ')}`
        },
        { status: 400 }
      );
    }

    // Validate file type and size
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg'];
    const maxSize = 10 * 1024 * 1024; // 10MB

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Only JPEG, PNG, and JPG are allowed.' },
        { status: 400 }
      );
    }

    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File size too large. Maximum size is 10MB.' },
        { status: 400 }
      );
    }

    // Validate pose type
    const validPoseTypes = ['center', 'left', 'right', 'static'];
    if (!validPoseTypes.includes(poseType)) {
      return NextResponse.json(
        { error: 'Invalid pose type. Valid types are: center, left, right, static.' },
        { status: 400 }
      );
    }

    // Get session and customer info
    const { data: session, error: sessionError } = await supabaseAdmin
      .from('verification_sessions')
      .select('id, customer_id, status')
      .eq('id', sessionId)
      .eq('organization_id', organizationId)
      .single();

    if (sessionError || !session) {
      console.error('Session validation failed:', sessionError);
      return NextResponse.json(
        { 
          error: 'Invalid session',
          message: 'Session not found or does not belong to your organization'
        },
        { status: 404 }
      );
    }

    console.log('Found session:', {
      sessionId: session.id,
      customerId: session.customer_id,
      status: session.status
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
      return NextResponse.json(
        { 
          error: 'Upload failed',
          message: 'Failed to upload the liveness photo. Please try again.'
        },
        { status: 500 }
      );
    }

    console.log('✅ Storage upload successful');

    // Get public URL for the uploaded file
    const { data: urlData } = supabaseAdmin.storage
      .from('liveness-checks')
      .getPublicUrl(fileName);

    const publicUrl = urlData.publicUrl;
    console.log('File public URL:', publicUrl);

    // Check if there's an existing liveness check for this session
    const checkType = poseType === 'static' ? 'passive' : 'active';
    const detectionMethod = poseType === 'static' ? 'static_photo' : 'head_movement';

    const { data: existingCheck } = await supabaseAdmin
      .from('liveness_checks')
      .select('id, result')
      .eq('session_id', sessionId)
      .eq('customer_id', session.customer_id)
      .eq('check_type', checkType)
      .eq('detection_method', detectionMethod)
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
        return NextResponse.json(
          { 
            error: 'Database error',
            message: 'Liveness photo uploaded but failed to update verification record'
          },
          { status: 500 }
        );
      }

      livenessCheckId = updatedCheck.id;
    } else {
      // Create new record
      const { data: newLivenessCheck, error: createError } = await supabaseAdmin
        .from('liveness_checks')
        .insert({
          session_id: sessionId,
          customer_id: session.customer_id,
          check_type: checkType,
          detection_method: detectionMethod,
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
        return NextResponse.json(
          { 
            error: 'Database error',
            message: 'Liveness photo uploaded but failed to create verification record'
          },
          { status: 500 }
        );
      }

      livenessCheckId = newLivenessCheck.id;
    }

    console.log('✅ Liveness check record processed:', livenessCheckId);

    return NextResponse.json({
      success: true,
      message: 'Liveness photo uploaded successfully',
      url: publicUrl,
      liveness_check_id: livenessCheckId,
      pose_type: poseType
    });

  } catch (error) {
    console.error('Liveness upload error:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: 'An unexpected error occurred during liveness photo upload'
      },
      { status: 500 }
    );
  }
} 