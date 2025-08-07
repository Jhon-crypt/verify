import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { openai } from '../../../../../lib/openai';

interface DocumentFile {
  file_url: string;
  file_type: string;
  status: string;
}

interface SessionFile {
  file_type: string;
  file_path: string;
  file_name?: string;
  file_size?: number;
  mime_type?: string;
  upload_status?: string;
  extracted_data?: Record<string, unknown>;
  quality_score?: number;
}

interface Document {
  id: string;
  document_type: string;
  extracted_data: {
    full_name?: string;
    date_of_birth?: string;
    document_number?: string;
    expiry_date?: string;
    nationality?: string;
    face_confidence?: number;
    document_type?: string;
    issuing_country?: string;
    [key: string]: unknown;
  } | null;
  front_image_url?: string;
  back_image_url?: string;
  document_files?: DocumentFile[];
  additional_images?: string[];
}

interface Check {
  confidence_score: number | null;
  result: {
    face_match_results?: Array<{
      document_type: string;
      confidence: number;
      matched: boolean;
      details: string;
    }>;
    images?: {
      front?: string;
      left?: string;
      right?: string;
    };
    [key: string]: unknown;
  } | null;
}

interface Step {
  step_type: string;
  step_name: string;
  input_data: Record<string, unknown>;
}

interface Configuration {
  id: string;
  organization_id: string;
}

interface VerificationData {
  personalInfo: {
    fullName: string | null;
    email: string | null;
    phone: string | null;
    dateOfBirth: string | null;
    nationality: string | null;
    gender: string | null;
    address: string | null;
    city: string | null;
    state: string | null;
    country: string | null;
    postalCode: string | null;
  };
  documents: Array<{
    type: string;
    extractedData: Document['extracted_data'];
    imageUrls: Array<string | undefined>;
    extractedFields: {
      fullName?: string;
      dateOfBirth?: string;
      documentNumber?: string;
      expiryDate?: string;
      nationality?: string;
      faceConfidence?: number;
      documentType?: string;
      issuingCountry?: string;
    };
  }>;
  livenessCheck: Array<{
    confidenceScore: number | null;
    result: Check['result'];
    imageUrls?: {
      center?: string;
      front?: string;
      left?: string;
      right?: string;
      static?: string;
      static_face?: string;
    };
    faceMatchResults: Array<{
      documentType: string;
      confidence: number;
      matched: boolean;
      details: string;
    }>;
  }>;
  verificationSteps: Array<{
    type: string;
    name: string;
    data: Record<string, unknown>;
  }>;
}

export async function POST(
  request: NextRequest
) {
  try {
    // Handle dynamic route parameter from URL
    const url = new URL(request.url);
    const pathParts = url.pathname.split('/');
    const verificationId = pathParts[pathParts.indexOf('verify') + 1];
    console.log('[POST] Verification ID:', verificationId);

    if (!verificationId) {
      console.log('[POST] Error: No verification ID provided');
      return NextResponse.json(
        { error: 'Verification ID is required' },
        { status: 400 }
      );
    }

    // Get customer ID from request body
    const body = await request.json();
    const { customerId } = body;
    console.log('[POST] Customer ID from request body:', customerId);

    if (!customerId) {
      console.log('[POST] Error: No customer ID provided');
      return NextResponse.json(
        { error: 'Customer ID is required' },
        { status: 400 }
      );
    }

    // Get customer data with all related files
    const { data: customer, error: customerError } = await supabaseAdmin
      .from('customers')
      .select(`
        *,
        customer_documents(*),
        customer_addresses(*),
        liveness_checks(*)
      `)
      .eq('id', customerId)
      .single();

    if (customerError) {
      console.error('[POST] Error fetching customer:', customerError);
      return NextResponse.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }

    console.log('[POST] Raw customer documents:', customer.customer_documents?.map((doc: Document) => ({
      id: doc.id,
      type: doc.document_type,
      front_url: doc.front_image_url,
      back_url: doc.back_image_url,
      additional: doc.additional_images
    })));

    // First try to find session by unique short ID (for V1 API sessions)
    let configuration: Configuration;

    const { data: v1Session, error: v1SessionError } = await supabaseAdmin
      .from('verification_sessions')
      .select(`
        *,
        session_steps(*),
        session_files(*),
        verification_configurations!inner(
          id,
          organization_id
        )
      `)
      .eq('result_data->>unique_short_id', verificationId)
      .single();

    if (!v1SessionError && v1Session) {
      // Found session by unique short ID (V1 API session)
      console.log('[POST] Found V1 API session by unique short ID:', v1Session.id);
      configuration = {
        id: v1Session.configuration_id,
        organization_id: v1Session.organization_id
      };
    } else {
      // Try to find configuration by public_url (normal verification)
      const { data: configData, error: configError } = await supabaseAdmin
      .from('verification_configurations')
      .select('id, organization_id')
      .like('public_url', `%${verificationId}%`)
      .eq('status', 'published')
      .single();

    if (configError) {
      console.error('[POST] Error fetching configuration:', configError);
      return NextResponse.json(
        { error: 'Configuration not found' },
        { status: 404 }
      );
    }

      configuration = configData;
    }

    // Get session data - use V1 session if found, otherwise lookup by customer/config
    let sessionData;
    let sessionError;
    let sessionDataArray;

    if (v1Session) {
      // Validate that the customer ID matches the V1 session
      if (v1Session.customer_id !== customerId) {
        console.error('[POST] Customer ID mismatch for V1 session:', {
          sessionCustomerId: v1Session.customer_id,
          requestCustomerId: customerId
        });
        return NextResponse.json(
          { error: 'Invalid customer for this verification session' },
          { status: 400 }
        );
      }
      
      // Use the V1 session data we already found
      sessionData = v1Session;
      sessionError = null;
      sessionDataArray = [v1Session];
      console.log('[POST] Using V1 session data:', v1Session.id);
    } else {
    // Get session data using both customer ID and configuration ID
      const sessionQuery = await supabaseAdmin
      .from('verification_sessions')
      .select(`
        *,
        session_steps(*),
        session_files(*)
      `)
      .eq('customer_id', customerId)
      .eq('configuration_id', configuration.id)
      .order('created_at', { ascending: false })
      .limit(1);

      sessionError = sessionQuery.error;
      sessionDataArray = sessionQuery.data;
    }
    
    if (sessionError || !sessionDataArray || sessionDataArray.length === 0) {
      console.error('[POST] Error fetching session:', sessionError);
      console.log('[POST] Customer ID:', customerId);
      console.log('[POST] Configuration ID:', configuration.id);
      
      // Try to find session with just customer ID as fallback
      const { data: fallbackSessionArray, error: fallbackError } = await supabaseAdmin
        .from('verification_sessions')
        .select(`
          *,
          session_steps(*),
          session_files(*)
        `)
        .eq('customer_id', customerId)
        .eq('organization_id', configuration.organization_id)
        .order('created_at', { ascending: false })
        .limit(1);

      if (fallbackError || !fallbackSessionArray || fallbackSessionArray.length === 0) {
        console.error('[POST] No session found even with fallback:', fallbackError);
        return NextResponse.json(
          { error: 'Session not found' },
          { status: 404 }
        );
      }

      console.log('[POST] Using fallback session:', fallbackSessionArray[0].id);
      // Use the fallback session and update its configuration_id
      sessionData = fallbackSessionArray[0];
      
      // Update the session with correct configuration_id
      await supabaseAdmin
        .from('verification_sessions')
        .update({ configuration_id: configuration.id })
        .eq('id', sessionData.id);
        
      sessionData.configuration_id = configuration.id;
    } else {
      // Use the found session
      sessionData = sessionDataArray[0];
    }

    console.log('[POST] Raw session files:', sessionData.session_files?.map((file: SessionFile) => ({
      type: file.file_type,
      path: file.file_path,
      name: file.file_name,
      mime_type: file.mime_type,
      size: file.file_size,
      quality_score: file.quality_score,
      extracted_data: file.extracted_data
    })));

    // Log session data
    console.log('[POST] Session data:', {
      customerId: sessionData?.customer_id,
      configurationId: sessionData?.configuration_id,
      stepsCount: sessionData?.session_steps?.length,
      filesCount: sessionData?.session_files?.length,
      customerDocumentsCount: customer.customer_documents?.length
    });

    // Combine document files from both customer_documents and session_files
    const allDocuments = [
      ...(customer.customer_documents || []).map((doc: Document) => {
        const imageUrls = [
          doc.front_image_url,
          doc.back_image_url,
          ...(doc.additional_images || [])
        ].filter((url): url is string => typeof url === 'string' && url.length > 0);
        
        console.log(`[POST] Document ${doc.id} URLs:`, {
          type: doc.document_type,
          front: doc.front_image_url,
          back: doc.back_image_url,
          additional: doc.additional_images,
          filtered: imageUrls
        });

        // Check if URLs are accessible
        imageUrls.forEach(async (url) => {
          try {
            const response = await fetch(url, { method: 'HEAD' });
            if (!response.ok) {
              console.error(`URL is not accessible: ${url}`);
            } else {
              console.log(`URL is accessible: ${url}`);
            }
          } catch (error) {
            console.error(`Error checking URL accessibility: ${url}`, error);
          }
        });
        
        return {
          type: doc.document_type,
          extractedData: doc.extracted_data,
          imageUrls,
          extractedFields: {
            fullName: doc.extracted_data?.full_name,
            dateOfBirth: doc.extracted_data?.date_of_birth,
            documentNumber: doc.extracted_data?.document_number,
            expiryDate: doc.extracted_data?.expiry_date,
            nationality: doc.extracted_data?.nationality,
            faceConfidence: doc.extracted_data?.face_confidence,
            documentType: doc.extracted_data?.document_type,
            issuingCountry: doc.extracted_data?.issuing_country,
            // Add utility bill specific fields
            ...(doc.document_type === 'utility_bill' && {
              utilityBillAddress: doc.extracted_data?.address,
              utilityBillType: doc.extracted_data?.utility_type,
              billingDate: doc.extracted_data?.billing_date
            })
          }
        };
      }),
      ...(sessionData.session_files || []).map((file: SessionFile) => {
        const imageUrls = [file.file_path].filter((url): url is string => typeof url === 'string' && url.length > 0);
        
        console.log(`[POST] Session file URLs:`, {
          type: file.file_type,
          path: file.file_path,
          filtered: imageUrls
        });

        // Check if URLs are accessible
        imageUrls.forEach(async (url) => {
          try {
            const response = await fetch(url, { method: 'HEAD' });
            if (!response.ok) {
              console.error(`URL is not accessible: ${url}`);
            } else {
              console.log(`URL is accessible: ${url}`);
            }
          } catch (error) {
            console.error(`Error checking URL accessibility: ${url}`, error);
          }
        });
        
        return {
          type: file.file_type,
          extractedData: null,
          imageUrls,
          extractedFields: {}
        };
      })
    ];

    // Log all document URLs
    console.log('[POST] All document URLs:', allDocuments.map(doc => ({
      type: doc.type,
      urls: doc.imageUrls
    })));

    // Prepare verification data for analysis
    const verificationData: VerificationData = {
      personalInfo: {
        fullName: customer.full_name,
        email: customer.email,
        phone: customer.phone,
        dateOfBirth: customer.date_of_birth,
        nationality: customer.nationality,
        gender: customer.gender,
        address: customer.customer_addresses?.[0]?.address_line_1,
        city: customer.customer_addresses?.[0]?.city,
        state: customer.customer_addresses?.[0]?.state_province,
        country: customer.customer_addresses?.[0]?.country,
        postalCode: customer.customer_addresses?.[0]?.postal_code
      },
      documents: allDocuments,
      livenessCheck: (customer.liveness_checks as Check[])?.map(check => ({
        confidenceScore: check.confidence_score,
        result: check.result,
        imageUrls: check.result?.images || {
          front: customer.avatar_url
        },
        faceMatchResults: (check.result?.face_match_results as Array<{
          document_type: string;
          confidence: number;
          matched: boolean;
          details: string;
        }> || []).map(match => ({
          documentType: match.document_type,
          confidence: match.confidence,
          matched: match.matched,
          details: match.details
        }))
      })) || [],
      verificationSteps: (sessionData.session_steps as Step[])?.map(step => ({
        type: step.step_type,
        name: step.step_name,
        data: step.input_data
      })) || []
    };

    console.log('[POST] Prepared verification data:', {
      documentsCount: verificationData.documents.length,
      livenessChecksCount: verificationData.livenessCheck.length,
      stepsCount: verificationData.verificationSteps.length,
      hasExtractedData: verificationData.documents.some(doc => doc.extractedData !== null),
      hasFaceMatchResults: verificationData.livenessCheck.some(check => check.faceMatchResults?.length > 0)
    });

    // Log verification steps
    console.log('[POST] Verification steps:', verificationData.verificationSteps);

    // Log verification documents with extracted data
    console.log('[POST] Verification documents:', verificationData.documents.map(doc => ({
      type: doc.type,
      hasExtractedData: !!doc.extractedData,
      extractedFields: doc.extractedFields
    })));

    // Log liveness checks with face matching
    console.log('[POST] Liveness checks:', verificationData.livenessCheck.map(check => ({
      confidenceScore: check.confidenceScore,
      faceMatchResults: check.faceMatchResults
    })));

    // Use GPT-4 to analyze the verification data
    console.log('[POST] Starting GPT-4 analysis');
    console.log('[POST] Data being sent to GPT-4:', JSON.stringify(verificationData, null, 2));
    
    // Prepare the content array with text and images
    type ContentItem = 
      | { type: "text"; text: string }
      | { type: "image_url"; image_url: { url: string } };

    const content: ContentItem[] = [
      {
        type: "text",
        text: `Analyze the following verification data and images:
${JSON.stringify(verificationData, null, 2)}`
      }
    ];

    // Add all document images
    verificationData.documents.forEach(doc => {
      if (doc.imageUrls && doc.imageUrls.length > 0) {
        doc.imageUrls.forEach(url => {
          if (url) {
            content.push({
              type: "image_url",
              image_url: { url }
            });
          }
        });
      }
    });

    // Add liveness check images if available
    verificationData.livenessCheck.forEach(check => {
      if (check.imageUrls) {
        // Add center pose (main front-facing pose)
        if (check.imageUrls.center) {
          content.push({
            type: "image_url",
            image_url: { url: check.imageUrls.center }
          });
        }
        // Add front pose (fallback for older records)
        if (check.imageUrls.front) {
          content.push({
            type: "image_url",
            image_url: { url: check.imageUrls.front }
          });
        }
        // Add left pose
        if (check.imageUrls.left) {
          content.push({
            type: "image_url",
            image_url: { url: check.imageUrls.left }
          });
        }
        // Add right pose
        if (check.imageUrls.right) {
          content.push({
            type: "image_url",
            image_url: { url: check.imageUrls.right }
          });
        }
        // Add static face match photo
        if (check.imageUrls.static) {
          content.push({
            type: "image_url",
            image_url: { url: check.imageUrls.static }
          });
        }
        // Fallback for legacy static_face records
        if (check.imageUrls.static_face) {
          content.push({
            type: "image_url",
            image_url: { url: check.imageUrls.static_face }
          });
        }
      }
    });

    // Fix URLs that point to old liveness-files bucket (should be liveness-checks)
    content.forEach(item => {
      if (item.type === 'image_url' && item.image_url.url.includes('/liveness-files/')) {
        const originalUrl = item.image_url.url;
        item.image_url.url = item.image_url.url.replace('/liveness-files/', '/liveness-checks/');
        console.log('[POST] Fixed bucket URL:', originalUrl, '->', item.image_url.url);
      }
    });

    // Use GPT-4 to analyze the verification data with timeout handling
    let analysisResult;
    try {
      const gptResponse = await openai.chat.completions.create({
        model: "gpt-4.1-mini",
        messages: [
          {
            role: "system",
            content: `You are a verification analysis system. Analyze the provided verification data and images to determine if the person has been properly verified. Consider:
1. face_match: Check if the face in the available document url provided is the same person with the liveness_check url provided, just this is enough, exclude differences in image quality, lighting, and pose, and we are not comparing face image available from the BVN,  Based on visual assessment, if the face in both images appears to belong to the same person, verify it for face_match
2. document_match: Check if extracted names, dates of birth in the documents url provided is the same as personal info, just this is enough,
3. liveness_check: Check if the face in this image URL appears human and resembles a typical ID photo. This is not a real-time liveness check — it is just a static image. Do not treat it as a biometric or video liveness check. Simply analyze the face in the still image as you would any other photo, As long The photo appears human verify it for livenessjust this is enough,
4. personal_info: Personal information consistency: Check if personal info matches across documents, 
   - Compare extracted names, dates of birth, just this is enough,
5. address_check: If utility bills are provided, verify that the address on the utility bill matches the address the user filled in their personal information. Compare the utility bill address with the user's provided address for consistency.
   provide a JSON response with the following structure:
{
  "face_match": {
    "verified": boolean,
    "confidence": number (0-5),
    "details": string
  },
  "document_match": {
    "verified": boolean,
    "confidence": number (0-5),
    "details": string
  },
  "liveness_check": {
    "verified": boolean,
    "confidence": number (0-5),
    "details": string
  },
  "personal_info": {
    "verified": boolean,
    "confidence": number (0-5),
    "details": string
  },
  "address_check": {
    "verified": boolean,
    "confidence": number (0-5),
    "details": string
  }
}`
          },
          {
            role: "user",
            content
          }
        ],
        response_format: { type: "json_object" }
      });

      analysisResult = JSON.parse(gptResponse.choices[0].message.content || '{}');
    } catch (error: unknown) {
      console.error('❌ GPT-4 analysis failed due to timeout:', error);
      
      // Handle image download timeout specifically  
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const errorObj = error as any;
      if (errorObj?.message?.includes('Timeout while downloading') || errorObj?.code === 'invalid_image_url') {
        console.log('🔄 Retrying analysis without images due to download timeout...');
        
        // Retry with text-only analysis (remove image URLs from content)
        const textOnlyContent = content.filter(item => item.type === 'text');
        
        const fallbackResponse = await openai.chat.completions.create({
          model: "gpt-4.1-mini", 
          messages: [
            {
              role: "system",
              content: `You are a verification analysis system. Analyze the provided verification data (text only, images unavailable due to network issues). Based on the structured data provided, determine verification status:
1. face_match: Set to false due to image unavailability
2. document_match: Check if extracted data matches personal info
3. liveness_check: Set to false due to image unavailability  
4. personal_info: Check consistency in provided data
5. address_check: If utility bills are provided, verify that the address on the utility bill matches the address the user filled in their personal information. Compare the utility bill address with the user's provided address for consistency.
Provide a JSON response with the same structure including address_check.`
            },
            {
              role: "user", 
              content: textOnlyContent
            }
          ],
          response_format: { type: "json_object" }
        });
        
        analysisResult = JSON.parse(fallbackResponse.choices[0].message.content || '{}');
      } else {
        throw error;
      }
    }
    console.log('[POST] GPT-4 analysis result:', analysisResult);

    // Calculate verification scores
    const verificationResult = {
      overall_score: 0,
      matches: {
        face_match: {
          score: analysisResult.face_match?.verified ? 100 : 0,
          status: analysisResult.face_match?.verified ? 'matched' : 'unmatched'
        },
        document_match: {
          score: analysisResult.document_match?.verified ? 100 : 0,
          status: analysisResult.document_match?.verified ? 'matched' : 'unmatched'
        },
        liveness_check: {
          score: analysisResult.liveness_check?.verified ? 100 : 0,
          status: analysisResult.liveness_check?.verified ? 'matched' : 'unmatched'
        },
        personal_info: {
          score: analysisResult.personal_info?.verified ? 100 : 0,
          status: analysisResult.personal_info?.verified ? 'matched' : 'unmatched'
        },
        address_check: {
          score: analysisResult.address_check?.verified ? 100 : 0,
          status: analysisResult.address_check?.verified ? 'matched' : 'unmatched'
        }
      }
    };

    // Calculate overall score (average of all scores)
    const scores = Object.values(verificationResult.matches).map(m => m.score);
    verificationResult.overall_score = scores.reduce((a, b) => a + b, 0) / scores.length;
    console.log('[POST] Final verification result:', verificationResult);

    // Update customer verification status based on overall score
    console.log('[POST] Updating customer verification status');
    const { error: customerUpdateError } = await supabaseAdmin
      .from('customers')
      .update({
        status: verificationResult.overall_score === 100 ? 'verified' : 'failed',
        verification_level: verificationResult.overall_score === 100 ? 'enhanced' : 'basic',
        verification_result: verificationResult,
        verified_at: verificationResult.overall_score === 100 ? new Date().toISOString() : null
      })
      .eq('id', customerId);

    if (customerUpdateError) {
      console.error('[POST] Error updating customer:', customerUpdateError);
      throw new Error(`Failed to update customer: ${customerUpdateError.message}`);
    }
    
    console.log('[POST] Updating session status');
    // Preserve existing result_data and merge with verification result
    const updatedResultData = {
      ...sessionData.result_data,
      verification_result: verificationResult,
      completed_at: new Date().toISOString()
    };
    
    await supabaseAdmin
      .from('verification_sessions')
      .update({
        status: verificationResult.overall_score === 100 ? 'passed' : 'failed',
        completed_at: new Date().toISOString(),
        overall_score: verificationResult.overall_score / 100,
        result_data: updatedResultData
      })
      .eq('id', sessionData.id);

    // Send webhook if configured and not already delivered
    try {
      const { data: webhooks } = await supabaseAdmin
        .from('session_webhooks')
        .select('webhook_url, delivery_status')
        .eq('session_id', sessionData.id)
        .limit(1);

      if (webhooks && webhooks.length > 0) {
        const webhook = webhooks[0];
        
        // Check if webhook has already been delivered successfully
        if (webhook.delivery_status === 'delivered') {
          console.log('[POST] Webhook already delivered for this session, skipping');
          return NextResponse.json(verificationResult);
        }
        
        const webhookUrl = webhook.webhook_url;
        console.log('[POST] Sending webhook to:', webhookUrl);

        const webhookPayload = {
          event_type: "verification_completed",
          session_id: sessionData.id,
          customer_id: customerId,
          status: verificationResult.overall_score === 100 ? "passed" : "failed",
          completed_at: new Date().toISOString(),
          verification_result: {
            overall_score: verificationResult.overall_score,
            matches: verificationResult.matches
          },
          customer_data: {
            id: customerId,
            full_name: customer.full_name,
            email: customer.email,
            phone: customer.phone,
            date_of_birth: customer.date_of_birth,
            status: verificationResult.overall_score === 100 ? "verified" : "failed",
            verification_level: verificationResult.overall_score === 100 ? "enhanced" : "basic",
            verified_at: verificationResult.overall_score === 100 ? new Date().toISOString() : null
          }
        };

        console.log('[POST] Webhook payload:', JSON.stringify(webhookPayload, null, 2));

        // Send webhook with timeout and retry logic
        const webhookResponse = await fetch(webhookUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'User-Agent': 'AutoVerify-Webhook/1.0'
          },
          body: JSON.stringify(webhookPayload),
          signal: AbortSignal.timeout(30000) // 30 second timeout
        });

        if (webhookResponse.ok) {
          console.log('[POST] Webhook sent successfully:', webhookResponse.status);
          
          // Log successful webhook delivery
          await supabaseAdmin
            .from('session_webhooks')
            .update({
              last_sent_at: new Date().toISOString(),
              delivery_status: 'delivered',
              response_code: webhookResponse.status
            })
            .eq('session_id', sessionData.id);
        } else {
          console.error('[POST] Webhook failed with status:', webhookResponse.status);
          
          // Log failed webhook delivery
          await supabaseAdmin
            .from('session_webhooks')
            .update({
              last_sent_at: new Date().toISOString(),
              delivery_status: 'failed',
              response_code: webhookResponse.status,
              error_message: `HTTP ${webhookResponse.status}: ${webhookResponse.statusText}`
            })
            .eq('session_id', sessionData.id);
        }
      } else {
        console.log('[POST] No webhook configured for this session');
      }
    } catch (webhookError) {
      console.error('[POST] Error sending webhook:', webhookError);
      
      // Log webhook error
      try {
        await supabaseAdmin
          .from('session_webhooks')
          .update({
            last_sent_at: new Date().toISOString(),
            delivery_status: 'failed',
            error_message: webhookError instanceof Error ? webhookError.message : 'Unknown webhook error'
          })
          .eq('session_id', sessionData.id);
      } catch (logError) {
        console.error('[POST] Error logging webhook failure:', logError);
      }
      
      // Don't fail the entire verification process if webhook fails
      console.log('[POST] Continuing despite webhook error - verification still completed');
    }

    console.log('[POST] Verification process completed successfully');
    return NextResponse.json(verificationResult);
  } catch (err) {
    console.error('Error processing verification:', err);
    return NextResponse.json(
      { error: 'Failed to process verification' },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest
) {
  try {
    // Handle dynamic route parameter from URL
    const url = new URL(request.url);
    const pathParts = url.pathname.split('/');
    const verificationId = pathParts[pathParts.indexOf('verify') + 1];
    console.log('[GET] Verification ID:', verificationId);

    if (!verificationId) {
      console.log('[GET] Error: No verification ID provided');
      return NextResponse.json(
        { error: 'Verification ID is required' },
        { status: 400 }
      );
    }

    // Get customer ID from query params
    const customerId = url.searchParams.get('customerId');
    console.log('[GET] Customer ID from query params:', customerId);

    if (!customerId) {
      console.log('[GET] Error: No customer ID provided');
      return NextResponse.json(
        { error: 'Customer ID is required' },
        { status: 400 }
      );
    }

    // Get customer verification result
    console.log('[GET] Fetching customer verification result for ID:', customerId);
    const { data: customer, error: customerError } = await supabaseAdmin
      .from('customers')
      .select('verification_result')
      .eq('id', customerId)
      .single();

    if (customerError || !customer) {
      console.error('[GET] Error fetching customer:', customerError);
      return NextResponse.json(
        { error: 'Customer not found' },
        { status: 404 }
      );
    }

    // // Return default values if verification_result is null
    // const defaultResult = {
    //   overall_score: 0,
    //   matches: {
    //     face_match: {
    //       score: 0,
    //       status: 'pending'
    //     },
    //     document_match: {
    //       score: 0,
    //       status: 'pending'
    //     },
    //     liveness_check: {
    //       score: 0,
    //       status: 'pending'
    //     },
    //     personal_info: {
    //       score: 0,
    //       status: 'pending'
    //     }
    //   }
    // };

    console.log('[GET] Found customer verification result:', customer.verification_result);
    return NextResponse.json(customer.verification_result);
  } catch (error) {
    console.error('[GET] Unexpected error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
} 