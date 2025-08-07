import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// GET /api/sessions/[id] - Get detailed session information
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    
    // Check if the ID is a UUID format or a session token
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
    
    // Build the query based on the ID format
    let query = supabaseAdmin
      .from('verification_sessions')
      .select(`
        id,
        session_token,
        external_reference,
        configuration_id,
        status,
        verification_method,
        required_checks,
        completed_checks,
        overall_score,
        confidence_score,
        risk_score,
        document_type,
        document_country,
        document_number,
        liveness_check_status,
        face_match_score,
        device_info,
        ip_address,
        user_agent,
        geolocation,
        started_at,
        completed_at,
        expires_at,
        failure_reasons,
        warnings,
        result_data,
        webhook_sent_at,
        webhook_response,
        created_at,
        updated_at,
        customers (
          id,
          external_id,
          full_name,
          email,
          phone,
          date_of_birth,
          gender,
          nationality,
          language,
          timezone,
          avatar_url,
          status,
          verification_level,
          overall_score,
          created_at,
          customer_addresses (
            id,
            type,
            address_line_1,
            address_line_2,
            city,
            state_province,
            postal_code,
            country,
            area,
            is_verified,
            verification_method,
            verified_at,
            created_at
          ),
          customer_documents (
            id,
            document_type,
            document_category,
            document_country,
            document_number,
            status,
            verification_method,
            verification_score,
            front_image_url,
            back_image_url,
            additional_images,
            extracted_data,
            quality_checks,
            security_checks,
            processed_at,
            verified_at,
            failure_reasons,
            failure_codes,
            created_at
          ),
          liveness_checks (
            id,
            check_type,
            detection_method,
            status,
            overall_score,
            confidence_score,
            liveness_score,
            quality_score,
            face_detected,
            face_count,
            spoof_detected,
            spoof_type,
            spoof_confidence,
            processing_time_ms,
            provider,
            model_version,
            started_at,
            completed_at,
            failure_reason,
            failure_code,
            created_at
          )
        ),
        session_steps (
          id,
          step_type,
          step_name,
          status,
          score,
          input_data,
          output_data,
          processing_time_ms,
          retry_count,
          started_at,
          completed_at,
          error_code,
          error_message,
          created_at
        ),
        session_files (
          id,
          file_type,
          file_name,
          file_size,
          mime_type,
          file_path,
          upload_status,
          processing_status,
          extracted_data,
          quality_score,
          quality_checks,
          created_at
        ),
        session_webhooks (
          id,
          webhook_url,
          event_type,
          payload,
          delivery_status,
          http_status_code,
          response_body,
          retry_count,
          created_at,
          delivered_at
        )
      `);
    
    // Apply the appropriate filter based on ID format
    if (isUUID) {
      query = query.eq('id', id);
    } else {
      query = query.eq('session_token', id);
    }
    
    const { data: session, error } = await query.single();

    if (error) {
      console.error('Error fetching session details:', error);
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { success: false, message: 'Session not found' },
          { status: 404 }
        );
      }
      return NextResponse.json(
        { success: false, message: 'Failed to fetch session details' },
        { status: 500 }
      );
    }

    // Transform the data for the frontend
    const customer = Array.isArray(session.customers) ? session.customers[0] : session.customers;
    
    const transformedSession = {
      // Basic session info
      id: session.session_token,
      sessionId: session.id,
      externalReference: session.external_reference,
      configurationId: session.configuration_id,
      status: session.status,
      verificationMethod: session.verification_method,
      
      // Checks and requirements
      requiredChecks: session.required_checks || [],
      completedChecks: session.completed_checks || [],
      
      // Scores
      overallScore: session.overall_score,
      confidenceScore: session.confidence_score,
      riskScore: session.risk_score,
      faceMatchScore: session.face_match_score,
      
      // Document information
      documentType: session.document_type,
      documentCountry: session.document_country,
      documentNumber: session.document_number,
      
      // Liveness check
      livenessCheckStatus: session.liveness_check_status,
      
      // Device and context
      deviceInfo: session.device_info,
      ipAddress: session.ip_address,
      userAgent: session.user_agent,
      geolocation: session.geolocation,
      
      // Timing
      startedAt: session.started_at,
      completedAt: session.completed_at,
      expiresAt: session.expires_at,
      createdAt: session.created_at,
      updatedAt: session.updated_at,
      
      // Results and errors
      failureReasons: session.failure_reasons || [],
      warnings: session.warnings || [],
      resultData: {
        // Original result data from database
        ...session.result_data,
        
        // Summary for quick reference
        summary: {
          session_id: session.id,
          session_token: session.session_token,
          customer_name: customer?.full_name || 'Unknown',
          customer_email: customer?.email || 'Unknown',
          verification_status: session.status,
          overall_score: session.overall_score || 0,
          started_at: session.started_at,
          completed_at: session.completed_at,
          duration_minutes: session.started_at && session.completed_at ? 
            Math.round((new Date(session.completed_at).getTime() - new Date(session.started_at).getTime()) / (1000 * 60)) : null,
          total_documents: session.session_files?.length || 0,
          total_steps: session.session_steps?.length || 0,
          completed_steps: session.session_steps?.filter(step => step.status === 'completed').length || 0,
          failed_steps: session.session_steps?.filter(step => step.status === 'failed').length || 0,
          total_warnings: session.warnings?.length || 0,
          total_failures: session.failure_reasons?.length || 0
        },
        
        // Comprehensive session details
        session_details: {
          id: session.id,
          session_token: session.session_token,
          external_reference: session.external_reference,
          configuration_id: session.configuration_id,
          status: session.status,
          verification_method: session.verification_method,
          required_checks: session.required_checks || [],
          completed_checks: session.completed_checks || [],
          overall_score: session.overall_score,
          confidence_score: session.confidence_score,
          risk_score: session.risk_score,
          face_match_score: session.face_match_score,
          document_type: session.document_type,
          document_country: session.document_country,
          document_number: session.document_number,
          liveness_check_status: session.liveness_check_status,
          device_info: session.device_info,
          ip_address: session.ip_address,
          user_agent: session.user_agent,
          geolocation: session.geolocation,
          started_at: session.started_at,
          completed_at: session.completed_at,
          expires_at: session.expires_at,
          created_at: session.created_at,
          updated_at: session.updated_at,
          failure_reasons: session.failure_reasons || [],
          warnings: session.warnings || [],
          webhook_sent_at: session.webhook_sent_at,
          webhook_response: session.webhook_response
        },
        
        // Complete customer details
        customer_details: customer ? {
          id: customer.id,
          external_id: customer.external_id,
          full_name: customer.full_name,
          email: customer.email,
          phone: customer.phone,
          date_of_birth: customer.date_of_birth,
          gender: customer.gender,
          nationality: customer.nationality,
          language: customer.language,
          timezone: customer.timezone,
          avatar_url: customer.avatar_url,
          status: customer.status,
          verification_level: customer.verification_level,
          overall_score: customer.overall_score,
          created_at: customer.created_at,
          
          // Customer addresses
          addresses: customer.customer_addresses?.map(addr => ({
            id: addr.id,
            type: addr.type,
            address_line_1: addr.address_line_1,
            address_line_2: addr.address_line_2,
            city: addr.city,
            state_province: addr.state_province,
            postal_code: addr.postal_code,
            country: addr.country,
            area: addr.area,
            is_verified: addr.is_verified,
            verification_method: addr.verification_method,
            verified_at: addr.verified_at,
            created_at: addr.created_at
          })) || [],
          
          // Customer documents
          documents: customer.customer_documents?.map(doc => ({
            id: doc.id,
            document_type: doc.document_type,
            document_category: doc.document_category,
            document_country: doc.document_country,
            document_number: doc.document_number,
            status: doc.status,
            verification_method: doc.verification_method,
            verification_score: doc.verification_score,
            front_image_url: doc.front_image_url,
            back_image_url: doc.back_image_url,
            additional_images: doc.additional_images,
            front_image_download_url: doc.front_image_url ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${doc.front_image_url}` : null,
            back_image_download_url: doc.back_image_url ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${doc.back_image_url}` : null,
            extracted_data: doc.extracted_data,
            quality_checks: doc.quality_checks,
            security_checks: doc.security_checks,
            processed_at: doc.processed_at,
            verified_at: doc.verified_at,
            failure_reasons: doc.failure_reasons,
            failure_codes: doc.failure_codes,
            created_at: doc.created_at
          })) || [],
          
          // Liveness checks
          liveness_checks: customer.liveness_checks?.map(check => ({
            id: check.id,
            check_type: check.check_type,
            detection_method: check.detection_method,
            status: check.status,
            overall_score: check.overall_score,
            confidence_score: check.confidence_score,
            liveness_score: check.liveness_score,
            quality_score: check.quality_score,
            face_detected: check.face_detected,
            face_count: check.face_count,
            spoof_detected: check.spoof_detected,
            spoof_type: check.spoof_type,
            spoof_confidence: check.spoof_confidence,
            processing_time_ms: check.processing_time_ms,
            provider: check.provider,
            model_version: check.model_version,
            started_at: check.started_at,
            completed_at: check.completed_at,
            failure_reason: check.failure_reason,
            failure_code: check.failure_code,
            created_at: check.created_at
          })) || []
        } : null,
        
        // Verification steps with detailed information
        verification_steps: session.session_steps?.map(step => ({
          id: step.id,
          step_type: step.step_type,
          step_name: step.step_name,
          status: step.status,
          score: step.score,
          input_data: step.input_data,
          output_data: step.output_data,
          processing_time_ms: step.processing_time_ms,
          retry_count: step.retry_count,
          started_at: step.started_at,
          completed_at: step.completed_at,
          error_code: step.error_code,
          error_message: step.error_message,
          created_at: step.created_at
        })) || [],
        
        // Document files with links and metadata
        uploaded_documents: session.session_files?.map(file => ({
          id: file.id,
          file_type: file.file_type,
          file_name: file.file_name,
          file_size: file.file_size,
          mime_type: file.mime_type,
          file_path: file.file_path,
          download_url: file.file_path ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${file.file_path}` : null,
          upload_status: file.upload_status,
          processing_status: file.processing_status,
          extracted_data: file.extracted_data,
          quality_score: file.quality_score,
          quality_checks: file.quality_checks,
          created_at: file.created_at
        })) || [],
        
        // Webhook information
        webhook_details: session.session_webhooks?.map(webhook => ({
          id: webhook.id,
          webhook_url: webhook.webhook_url,
          event_type: webhook.event_type,
          payload: webhook.payload,
          delivery_status: webhook.delivery_status,
          http_status_code: webhook.http_status_code,
          response_body: webhook.response_body,
          retry_count: webhook.retry_count,
          created_at: webhook.created_at,
          delivered_at: webhook.delivered_at
        })) || []
      },
      
      // Webhook info
      webhookSentAt: session.webhook_sent_at,
      webhookResponse: session.webhook_response,
      
      // Customer information
      customer: customer ? {
        id: customer.id,
        externalId: customer.external_id,
        name: customer.full_name,
        email: customer.email,
        phone: customer.phone,
        dateOfBirth: customer.date_of_birth,
        gender: customer.gender,
        nationality: customer.nationality,
        language: customer.language,
        timezone: customer.timezone,
        avatarUrl: customer.avatar_url,
        status: customer.status,
        verificationLevel: customer.verification_level,
        overallScore: customer.overall_score,
        joinedDate: customer.created_at
      } : null,
      
      // Session steps
      steps: session.session_steps?.map(step => ({
        id: step.id,
        type: step.step_type,
        name: step.step_name,
        status: step.status,
        score: step.score,
        inputData: step.input_data,
        outputData: step.output_data,
        processingTimeMs: step.processing_time_ms,
        retryCount: step.retry_count,
        startedAt: step.started_at,
        completedAt: step.completed_at,
        errorCode: step.error_code,
        errorMessage: step.error_message,
        createdAt: step.created_at
      })) || [],
      
      // Session files
      files: session.session_files?.map(file => ({
        id: file.id,
        type: file.file_type,
        name: file.file_name,
        size: file.file_size,
        mimeType: file.mime_type,
        path: file.file_path,
        uploadStatus: file.upload_status,
        processingStatus: file.processing_status,
        extractedData: file.extracted_data,
        qualityScore: file.quality_score,
        qualityChecks: file.quality_checks,
        createdAt: file.created_at
      })) || [],
      
      // Webhooks
      webhooks: session.session_webhooks?.map(webhook => ({
        id: webhook.id,
        url: webhook.webhook_url,
        eventType: webhook.event_type,
        payload: webhook.payload,
        deliveryStatus: webhook.delivery_status,
        httpStatusCode: webhook.http_status_code,
        responseBody: webhook.response_body,
        retryCount: webhook.retry_count,
        createdAt: webhook.created_at,
        deliveredAt: webhook.delivered_at
      })) || []
    };

    return NextResponse.json({
      success: true,
      session: transformedSession
    });

  } catch (error) {
    console.error('Error in session details API:', error);
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
} 