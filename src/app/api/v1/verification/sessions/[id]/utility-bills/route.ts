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

// POST handler for utility bills upload
async function postHandler(
  request: NextRequest,
  context: HandlerContext,
  authResult: AuthResult
) {
  try {
    const params = await context.params;
    const sessionId = Array.isArray(params.id) ? params.id[0] : params.id;
    const organizationId = authResult.organizationId!;
    
    console.log('=== Utility Bills Upload V1 API Started ===');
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
        message: 'This session requires a verification configuration for utility bills verification'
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

    // Check if utility bills verification is enabled in configuration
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
    
    const utilityBillsEnabled = verificationSteps?.verification_fields?.utilityBills === true;

    if (!utilityBillsEnabled) {
      return NextResponse.json({
        success: false,
        error: 'Utility bills verification not enabled',
        message: 'Utility bills verification is not enabled for this verification configuration'
      }, { status: 400 });
    }

    // Get form data
    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file || !(file instanceof File)) {
      return NextResponse.json({
        success: false,
        error: 'File required',
        message: 'A utility bill file is required for address verification'
      }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/png', 'image/jpg', 'image/pjpeg', 'application/pdf'];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      return NextResponse.json({
        success: false,
        error: 'Invalid file type',
        message: `File type must be one of: ${allowedTypes.join(', ')}`
      }, { status: 400 });
    }

    // Validate file size (max 15MB for PDFs, 10MB for images)
    const maxSize = file.type === 'application/pdf' ? 15 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json({
        success: false,
        error: 'File too large',
        message: `File size must be less than ${maxSize / (1024 * 1024)}MB`
      }, { status: 400 });
    }

    console.log('File validation passed:', {
      name: file.name,
      size: file.size,
      type: file.type
    });

    // Get customer email for folder structure
    const { data: customer, error: customerError } = await supabaseAdmin
      .from('customers')
      .select('email')
      .eq('id', session.customer_id)
      .single();

    if (customerError || !customer) {
      console.error('Error fetching customer:', customerError);
      return NextResponse.json({
        success: false,
        error: 'Customer not found',
        message: 'Unable to find customer information'
      }, { status: 404 });
    }

    // Generate unique filename
    const timestamp = Date.now();
    const fileExtension = file.name.split('.').pop();
    const fileName = `${organizationId}/${customer.email}/utility_bill_${timestamp}.${fileExtension}`;

    console.log('Generated filename:', fileName);

    // Convert file to buffer
    const fileBuffer = await file.arrayBuffer();

    console.log('=== Starting Storage Upload ===');
    
    // Upload to Supabase Storage
    const { error: uploadError } = await supabaseAdmin.storage
      .from('verification-documents')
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
        message: 'Unable to upload utility bill. Please try again.',
        details: uploadError.message
      }, { status: 500 });
    }

    console.log('✅ Storage upload successful');

    // Get public URL for the uploaded file
    const { data: urlData } = supabaseAdmin.storage
      .from('verification-documents')
      .getPublicUrl(fileName);

    const publicUrl = urlData.publicUrl;
    console.log('File public URL:', publicUrl);

    // Check if utility bill document already exists for this customer
    const { data: existingDoc } = await supabaseAdmin
      .from('customer_documents')
      .select('id')
      .eq('customer_id', session.customer_id)
      .eq('document_type', 'utility_bill')
      .eq('session_id', sessionId)
      .single();

    let documentId;

    if (existingDoc) {
      // Update existing document
      const { data: updatedDoc, error: updateError } = await supabaseAdmin
        .from('customer_documents')
        .update({
          front_image_url: publicUrl,
          status: 'pending',
          document_category: 'address_verification',
          document_country: 'NG', // Default to Nigeria, could be made configurable
          verification_method: 'manual_review',
          updated_at: new Date().toISOString()
        })
        .eq('id', existingDoc.id)
        .select('id')
        .single();

      if (updateError || !updatedDoc) {
        console.error('Error updating document:', updateError);
        return NextResponse.json({
          success: false,
          error: 'Failed to update document record',
          message: 'Utility bill uploaded but document record update failed'
        }, { status: 500 });
      }

      documentId = updatedDoc.id;
    } else {
      // Create new document record
      const { data: newDoc, error: createError } = await supabaseAdmin
        .from('customer_documents')
        .insert({
          customer_id: session.customer_id,
          session_id: sessionId,
          document_type: 'utility_bill',
          document_category: 'address_verification',
          document_country: 'NG',
          status: 'pending',
          front_image_url: publicUrl,
          verification_method: 'manual_review',
          extracted_data: {
            document_type: 'utility_bill',
            uploaded_at: new Date().toISOString(),
            original_filename: file.name
          },
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .select('id')
        .single();

      if (createError || !newDoc) {
        console.error('Error creating document:', createError);
        return NextResponse.json({
          success: false,
          error: 'Failed to create document record',
          message: 'Utility bill uploaded but document record creation failed'
        }, { status: 500 });
      }

      documentId = newDoc.id;
    }

    console.log('✅ Document record created/updated:', documentId);

    return NextResponse.json({
      success: true,
      message: 'Utility bill uploaded successfully',
      data: {
        document_id: documentId,
        document_type: 'utility_bill',
        file_url: publicUrl,
        status: 'pending',
        uploaded_at: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ Utility bills upload V1 API error:', error);
    return NextResponse.json({
      success: false,
      error: 'Utility bills upload failed',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    }, { status: 500 });
  }
}

// Export authenticated handler
export const POST = createAuthenticatedHandler(postHandler); 