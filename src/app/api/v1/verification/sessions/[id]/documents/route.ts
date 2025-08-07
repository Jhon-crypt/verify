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

// Other methods not supported
export async function GET() {
  return handleUnsupportedMethod();
}

export async function PUT() {
  return handleUnsupportedMethod();
}

export async function DELETE() {
  return handleUnsupportedMethod();
}

export async function PATCH() {
  return handleUnsupportedMethod();
}

// POST handler for document uploads
async function postHandler(
  request: NextRequest,
  context: HandlerContext,
  authResult: AuthResult
) {
  try {
    const params = await context.params;
    const sessionId = Array.isArray(params.id) ? params.id[0] : params.id;
    const organizationId = authResult.organizationId!;
    
    console.log('=== Document Upload V1 API Started ===');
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

    // Debug request headers and content type
    const contentType = request.headers.get('content-type');
    const contentLength = request.headers.get('content-length');
    console.log('Request Content-Type:', contentType);
    console.log('Request Content-Length:', contentLength);
    console.log('Request method:', request.method);
    
    // Get form data with specific handling for WhatsApp images
    let formData: FormData;
    try {
      // Clone the request to try parsing with different approaches
      const requestClone = request.clone();
      formData = await requestClone.formData();
    } catch (error) {
      console.error('Initial FormData parsing failed:', error);
      
      // Try alternative approach for problematic files (like WhatsApp images)
      try {
        console.log('Trying alternative FormData parsing...');
        const buffer = await request.arrayBuffer();
        console.log('Request buffer size:', buffer.byteLength);
        
        // Create a new request from the buffer
        const newRequest = new Request(request.url, {
          method: request.method,
          headers: request.headers,
          body: buffer
        });
        
        formData = await newRequest.formData();
        console.log('✅ Alternative FormData parsing succeeded');
      } catch (secondError) {
        console.error('Alternative FormData parsing also failed:', secondError);
        console.error('Request Content-Type was:', contentType);
        console.error('Request Content-Length was:', contentLength);
        
        // Check if it's a size issue
        if (contentLength && parseInt(contentLength) > 50 * 1024 * 1024) { // 50MB
          return NextResponse.json({
            success: false,
            error: 'File too large',
            message: 'File size exceeds maximum limit. Please use a smaller image.'
          }, { status: 413 });
        }
        
        return NextResponse.json({
          success: false,
          error: 'Invalid file format',
          message: 'Unable to process this WhatsApp image. Please save the image to your device first, then upload the saved copy.'
        }, { status: 400 });
      }
    }

    const file = formData.get('file') as File;
    const documentType = formData.get('documentType') as string;

    console.log('Form data received:', {
      fileExists: !!file,
      fileType: file instanceof File ? file.type : undefined,
      fileSize: file instanceof File ? file.size : undefined,
      documentType
    });

    if (!file || !(file instanceof File)) {
      return NextResponse.json({
        success: false,
        error: 'File required',
        message: 'A document file is required'
      }, { status: 400 });
    }

    if (!documentType) {
      return NextResponse.json({
        success: false,
        error: 'Document type required',
        message: 'documentType field is required'
      }, { status: 400 });
    }

    // Validate document type (BVN is handled by separate endpoint)
    const allowedDocTypes = ['nin', 'passport', 'driversLicense'];
    if (!allowedDocTypes.includes(documentType)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid document type',
        message: `Document type must be one of: ${allowedDocTypes.join(', ')}. Note: BVN verification uses a separate endpoint.`
      }, { status: 400 });
    }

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
        message: 'This session requires a verification configuration to upload documents'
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

    // Check if document type is enabled in configuration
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
    
    // Only check file-based documents (not BVN which uses separate endpoint)
    const documentEnabled = verificationSteps?.government_data_fields?.[documentType] === true;

    if (!documentEnabled) {
      const docTypeNames = {
        nin: 'NIN document upload',
        passport: 'Passport document upload', 
        driversLicense: 'Driver\'s License document upload'
      };
      
      return NextResponse.json({
        success: false,
        error: `${docTypeNames[documentType as keyof typeof docTypeNames]} not enabled`,
        message: `${docTypeNames[documentType as keyof typeof docTypeNames]} is not enabled for this verification configuration. BVN verification uses a separate endpoint.`
      }, { status: 400 });
    }

    // Validate file type
    const allowedTypes = [
      'image/jpeg', 
      'image/jpg', 
      'image/png', 
      'image/pjpeg',
      'image/webp',
      'image/bmp',
      'image/tiff',
      'image/tif',
      'image/gif',
      'image/heic',
      'image/heif'
    ];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      return NextResponse.json({
        success: false,
        error: 'Invalid file type',
        message: `File type must be one of: ${allowedTypes.join(', ')}`
      }, { status: 400 });
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      return NextResponse.json({
        success: false,
        error: 'File too large',
        message: 'File size must be less than 10MB'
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

    // Generate unique filename (clean filename for WhatsApp images)
    const timestamp = Date.now();
    let fileExtension = file.name.split('.').pop() || 'jpg';
    
    // Clean filename for WhatsApp images and other problematic filenames
    const originalName = file.name || 'unknown';
    console.log('Original filename:', originalName);
    
    // Remove special characters and spaces from extension
    fileExtension = fileExtension.toLowerCase().replace(/[^a-z0-9]/g, '');
    
    // Ensure valid extension
    if (!fileExtension || !['jpg', 'jpeg', 'png', 'webp', 'bmp', 'tiff', 'tif', 'gif', 'heic', 'heif'].includes(fileExtension)) {
      fileExtension = 'jpg'; // Default to jpg for unknown extensions
    }
    
    const fileName = `${organizationId}/${customer.email}/${documentType}_${timestamp}.${fileExtension}`;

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
        message: 'Unable to upload document. Please try again.',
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

    // Check if document already exists for this customer and type
    const { data: existingDoc } = await supabaseAdmin
      .from('customer_documents')
      .select('id')
      .eq('customer_id', session.customer_id)
      .eq('document_type', documentType)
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
          document_category: 'identity',
          document_country: 'NG', // Default to Nigeria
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
          message: 'Document uploaded but document record update failed'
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
          document_type: documentType,
          document_category: 'identity',
          document_country: 'NG',
          status: 'pending',
          front_image_url: publicUrl,
          verification_method: 'manual_review',
          extracted_data: {
            document_type: documentType,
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
          message: 'Document uploaded but document record creation failed'
        }, { status: 500 });
      }

      documentId = newDoc.id;
    }

    console.log('✅ Document record created/updated:', documentId);

    return NextResponse.json({
      success: true,
      message: 'Document uploaded successfully',
      data: {
        document_id: documentId,
        document_type: documentType,
        file_url: publicUrl,
        status: 'pending',
        uploaded_at: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('❌ Document upload V1 API error:', error);
    return NextResponse.json({
      success: false,
      error: 'Document upload failed',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    }, { status: 500 });
  }
}

// Remove old method exports and replace with authenticated handler
export const POST = createAuthenticatedHandler(postHandler); 