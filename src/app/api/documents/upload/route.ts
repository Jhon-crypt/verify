import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    console.log('=== Document Upload Started ===');
    
    const formData = await request.formData();
    const file = formData.get('file') as File;
    const documentType = formData.get('documentType') as string;
    const email = formData.get('email') as string;
    const organizationId = formData.get('organizationId') as string;
    const sessionId = formData.get('sessionId') as string;

    console.log('Upload parameters:', {
      fileSize: file?.size,
      documentType,
      email,
      organizationId,
      sessionId
    });

    if (!file || !documentType || !email || !organizationId || !sessionId) {
      const missingFields = [];
      if (!file) missingFields.push('file');
      if (!documentType) missingFields.push('documentType');
      if (!email) missingFields.push('email');
      if (!organizationId) missingFields.push('organizationId');
      if (!sessionId) missingFields.push('sessionId');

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
    const maxSize = 20 * 1024 * 1024; // 20MB

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Only JPEG, JPG, PNG, WebP, BMP, TIFF, GIF, and HEIC image formats are allowed.' },
        { status: 400 }
      );
    }

    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File size too large. Maximum size is 20MB.' },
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
    const fileName = `${organizationId}/${email}/${documentType}_${timestamp}.${fileExtension}`;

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
      return NextResponse.json(
        { 
          error: 'Failed to upload file to storage',
          details: uploadError.message,
          code: uploadError.message
        },
        { status: 500 }
      );
    }

    console.log('✅ Storage upload successful');

    // Get public URL for the uploaded file
    const { data: urlData } = supabaseAdmin.storage
      .from('verification-documents')
      .getPublicUrl(fileName);

    const publicUrl = urlData.publicUrl;
    console.log('Generated public URL:', publicUrl);

    // Verify the document doesn't already exist
    const { data: existingDocs, error: existingError } = await supabaseAdmin
      .from('customer_documents')
      .select('id, document_type, created_at')
      .eq('customer_id', session.customer_id)
      .eq('document_type', documentType)
      .order('created_at', { ascending: false });

    if (existingError) {
      console.error('Error checking existing documents:', existingError);
    }

    console.log('Found existing documents:', existingDocs);

    if (existingDocs && existingDocs.length > 0) {
      // Delete all existing documents of this type
      const { error: deleteError } = await supabaseAdmin
        .from('customer_documents')
        .delete()
        .eq('customer_id', session.customer_id)
        .eq('document_type', documentType);

      if (deleteError) {
        console.error('Error deleting existing documents:', deleteError);
        return NextResponse.json({
          success: false,
          error: 'Database error',
          message: 'Failed to update document record'
        }, { status: 500 });
      }

      console.log('✅ Deleted existing documents');
    }

    // Create new document
    const documentData = {
      customer_id: session.customer_id,
      session_id: sessionId,
      document_type: documentType,
      document_category: 'identity',
      document_country: 'NGA',
      status: 'pending',
      verification_method: 'ocr',
      front_image_url: publicUrl,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    console.log('Creating new document record:', documentData);

    const { data: documentRecord, error: documentError } = await supabaseAdmin
      .from('customer_documents')
      .insert(documentData)
      .select()
      .single();

    if (documentError) {
      console.error('Error creating document record:', documentError);
      return NextResponse.json({
        success: false,
        error: 'Database error',
        message: 'Failed to create document record'
      }, { status: 500 });
    }

    console.log('✅ Document record created:', documentRecord.id);

    return NextResponse.json({
      success: true,
      document: {
        id: documentRecord.id,
        file_url: publicUrl,
        document_type: documentType,
        status: 'pending'
      }
    });

  } catch (error) {
    console.error('Document upload error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to upload document',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
} 