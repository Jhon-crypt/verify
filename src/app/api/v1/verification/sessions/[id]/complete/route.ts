import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { openai } from '@/lib/openai';
import { createAuthenticatedHandler } from '@/app/api/v1/middleware/auth';

interface HandlerContext {
  params: Promise<{ [key: string]: string | string[] }>;
}

interface AuthResult {
  isValid: boolean;
  organizationId?: string;
  apiKeyId?: string;
  error?: string;
}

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
      center?: string;
      left?: string;
      right?: string;
      static_face?: string;
    };
    [key: string]: unknown;
  } | null;
}

interface Step {
  step_type: string;
  step_name: string;
  input_data: Record<string, unknown>;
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

async function validateSession(sessionId: string, organizationId: string): Promise<{
  session: {
    id: string;
    customer_id: string;
    organization_id: string;
    status: string;
    session_steps: Step[];
    session_files: SessionFile[];
    result_data: Record<string, unknown>;
    [key: string]: unknown;
  };
  customer: {
    id: string;
    full_name: string;
    email: string;
    phone: string;
    date_of_birth: string;
    nationality: string;
    gender: string;
    customer_documents: Document[];
    customer_addresses: Array<{
      address_line_1: string;
      city: string;
      state_province: string;
      country: string;
      postal_code: string;
    }>;
    liveness_checks: Check[];
    avatar_url: string;
    [key: string]: unknown;
  };
} | {
  error: string;
  message: string;
  status: number;
}> {
  const { data: session, error } = await supabaseAdmin
    .from('verification_sessions')
    .select(`
      *,
      session_steps(*),
      session_files(*)
    `)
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

  // Get customer data with all related files
  const { data: customer, error: customerError } = await supabaseAdmin
    .from('customers')
    .select(`
      *,
      customer_documents(*),
      customer_addresses(*),
      liveness_checks(*)
    `)
    .eq('id', session.customer_id)
    .single();

  if (customerError) {
    console.error('Error fetching customer:', customerError);
    return {
      error: 'Customer not found',
      message: 'Unable to find customer information for this session',
      status: 404
    };
  }

  return { session, customer };
}

// POST handler for completing verification
async function postHandler(
  request: NextRequest,
  context: HandlerContext,
  authResult: AuthResult
) {
  try {
    const params = await context.params;
    const sessionId = Array.isArray(params.id) ? params.id[0] : params.id;
    const organizationId = authResult.organizationId!;
    
    console.log('=== V1 Complete Verification Started ===');
    console.log('Session ID:', sessionId);
    console.log('Organization ID:', organizationId);

    // Validate session and get customer data
    const validation = await validateSession(sessionId, organizationId);
    if ('error' in validation) {
      console.error('Session validation failed:', validation);
      return NextResponse.json({ 
        success: false,
        error: validation.error, 
        message: validation.message 
      }, { status: validation.status });
    }

    const { session, customer } = validation;

    console.log('Session and customer data loaded:', {
      customerId: session.customer_id,
      configurationId: session.configuration_id,
      stepsCount: session.session_steps?.length,
      filesCount: session.session_files?.length,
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
        
        console.log(`Document ${doc.id} URLs:`, {
          type: doc.document_type,
          front: doc.front_image_url,
          back: doc.back_image_url,
          additional: doc.additional_images,
          filtered: imageUrls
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
      ...(session.session_files || []).map((file: SessionFile) => {
        const imageUrls = [file.file_path].filter((url): url is string => typeof url === 'string' && url.length > 0);
        
        console.log('Session file URLs:', {
          type: file.file_type,
          path: file.file_path,
          filtered: imageUrls
        });
        
        return {
          type: file.file_type,
          extractedData: null,
          imageUrls,
          extractedFields: {}
        };
      })
    ];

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
          static_face: customer.avatar_url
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
      verificationSteps: (session.session_steps as Step[])?.map(step => ({
        type: step.step_type,
        name: step.step_name,
        data: step.input_data
      })) || []
    };

    console.log('Prepared verification data:', {
      documentsCount: verificationData.documents.length,
      livenessChecksCount: verificationData.livenessCheck.length,
      stepsCount: verificationData.verificationSteps.length
    });

    // Prepare the content array with text and images for GPT-4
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

    console.log('Starting GPT-4 analysis with', content.length, 'content items');

    // Fix URLs that point to old liveness-files bucket (should be liveness-checks)
    content.forEach(item => {
      if (item.type === 'image_url' && item.image_url.url.includes('/liveness-files/')) {
        const originalUrl = item.image_url.url;
        item.image_url.url = item.image_url.url.replace('/liveness-files/', '/liveness-checks/');
        console.log('Fixed bucket URL:', originalUrl, '->', item.image_url.url);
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
1. face_match: Check if the face in the available document url provided is the same person with the liveness_check url provided, just this is enough, exclude differences in image quality, lighting, and pose, and we are not comparing face image available from the BVN, Based on visual assessment, if the face in both images appears to belong to the same person, verify it for face_match
2. document_match: Check if extracted names, dates of birth in the documents url provided is the same as personal info, just this is enough,
3. liveness_check: Check if the face in this image URL appears human and resembles a typical ID photo. This is not a real-time liveness check — it is just a static image. Do not treat it as a biometric or video liveness check. Simply analyze the face in the still image as you would any other photo, As long The photo appears human verify it for liveness just this is enough, the liveness images are in center pose, right and left pose also, 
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
2. document_match: Check if extracted names, dates of birth in the documents url provided is the same as personal info, just this is enough,
3. liveness_check: Set to false due to image unavailability  
4. personal_info: Check consistency in provided data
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
}.`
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
    console.log('GPT-4 analysis result:', analysisResult);

    // Calculate verification scores
    const verificationResult = {
      overall_score: 0,
      matches: {
        face_match: {
          score: analysisResult.face_match?.verified ? 100 : 0,
          status: analysisResult.face_match?.verified ? 'matched' : 'unmatched',
          details: analysisResult.face_match?.details || 'No details provided'
        },
        document_match: {
          score: analysisResult.document_match?.verified ? 100 : 0,
          status: analysisResult.document_match?.verified ? 'matched' : 'unmatched',
          details: analysisResult.document_match?.details || 'No details provided'
        },
        liveness_check: {
          score: analysisResult.liveness_check?.verified ? 100 : 0,
          status: analysisResult.liveness_check?.verified ? 'matched' : 'unmatched',
          details: analysisResult.liveness_check?.details || 'No details provided'
        },
        personal_info: {
          score: analysisResult.personal_info?.verified ? 100 : 0,
          status: analysisResult.personal_info?.verified ? 'matched' : 'unmatched',
          details: analysisResult.personal_info?.details || 'No details provided'
        },
        address_check: {
          score: analysisResult.address_check?.verified ? 100 : 0,
          status: analysisResult.address_check?.verified ? 'matched' : 'unmatched',
          details: analysisResult.address_check?.details || 'No details provided'
        }
      },
      analysis_details: analysisResult
    };

    // Calculate overall score (average of all scores)
    const scores = Object.values(verificationResult.matches).map(m => m.score);
    verificationResult.overall_score = scores.reduce((a, b) => a + b, 0) / scores.length;
    
    console.log('Final verification result:', verificationResult);

    // Update customer verification status based on overall score
    console.log('Updating customer verification status');
    const { error: customerUpdateError } = await supabaseAdmin
      .from('customers')
      .update({
        status: verificationResult.overall_score === 100 ? 'verified' : 'failed',
        verification_level: verificationResult.overall_score === 100 ? 'enhanced' : 'basic',
        verification_result: verificationResult,
        verified_at: verificationResult.overall_score === 100 ? new Date().toISOString() : null,
        overall_score: verificationResult.overall_score / 100
      })
      .eq('id', customer.id);

    if (customerUpdateError) {
      console.error('Error updating customer:', customerUpdateError);
      return NextResponse.json({
        success: false,
        error: 'Failed to update customer',
        message: 'Verification completed but failed to update customer record'
      }, { status: 500 });
    }
    
    console.log('Updating session status');
    // Preserve existing result_data and merge with verification result
    const updatedResultData = {
      ...session.result_data,
      verification_result: verificationResult,
      completed_at: new Date().toISOString()
    };
    
    const { error: sessionUpdateError } = await supabaseAdmin
      .from('verification_sessions')
      .update({
        status: verificationResult.overall_score === 100 ? 'passed' : 'failed',
        completed_at: new Date().toISOString(),
        overall_score: verificationResult.overall_score / 100,
        result_data: updatedResultData
      })
      .eq('id', session.id);

    if (sessionUpdateError) {
      console.error('Error updating session:', sessionUpdateError);
      return NextResponse.json({
        success: false,
        error: 'Failed to update session',
        message: 'Verification completed but failed to update session record'
      }, { status: 500 });
    }

    // Send webhook if configured
    try {
      const { data: webhooks } = await supabaseAdmin
        .from('session_webhooks')
        .select('webhook_url, delivery_status')
        .eq('session_id', session.id)
        .limit(1);

      if (webhooks && webhooks.length > 0) {
        const webhook = webhooks[0];
        
        // Check if webhook has already been delivered successfully
        if (webhook.delivery_status === 'delivered') {
          console.log('Webhook already delivered for this session, skipping');
        } else {
          const webhookUrl = webhook.webhook_url;
          console.log('Sending webhook to:', webhookUrl);

          const webhookPayload = {
            event_type: "verification_completed",
            session_id: session.id,
            customer_id: customer.id,
            status: verificationResult.overall_score === 100 ? "passed" : "failed",
            completed_at: new Date().toISOString(),
            verification_result: {
              overall_score: verificationResult.overall_score,
              matches: verificationResult.matches
            },
            customer_data: {
              id: customer.id,
              full_name: customer.full_name,
              email: customer.email,
              phone: customer.phone,
              date_of_birth: customer.date_of_birth,
              status: verificationResult.overall_score === 100 ? "verified" : "failed",
              verification_level: verificationResult.overall_score === 100 ? "enhanced" : "basic",
              verified_at: verificationResult.overall_score === 100 ? new Date().toISOString() : null
            }
          };

          console.log('Webhook payload:', JSON.stringify(webhookPayload, null, 2));

          // Send webhook with timeout
          const webhookResponse = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'User-Agent': 'AutoVerify-V1-Webhook/1.0'
            },
            body: JSON.stringify(webhookPayload),
            signal: AbortSignal.timeout(30000) // 30 second timeout
          });

          if (webhookResponse.ok) {
            console.log('Webhook sent successfully:', webhookResponse.status);
            
            // Log successful webhook delivery
            await supabaseAdmin
              .from('session_webhooks')
              .update({
                last_sent_at: new Date().toISOString(),
                delivery_status: 'delivered',
                response_code: webhookResponse.status
              })
              .eq('session_id', session.id);
          } else {
            console.error('Webhook failed with status:', webhookResponse.status);
            
            // Log failed webhook delivery
            await supabaseAdmin
              .from('session_webhooks')
              .update({
                last_sent_at: new Date().toISOString(),
                delivery_status: 'failed',
                response_code: webhookResponse.status,
                error_message: `HTTP ${webhookResponse.status}: ${webhookResponse.statusText}`
              })
              .eq('session_id', session.id);
          }
        }
      } else {
        console.log('No webhook configured for this session');
      }
    } catch (webhookError) {
      console.error('Error sending webhook:', webhookError);
      
      // Log webhook error but don't fail the verification
      try {
        await supabaseAdmin
          .from('session_webhooks')
          .update({
            last_sent_at: new Date().toISOString(),
            delivery_status: 'failed',
            error_message: webhookError instanceof Error ? webhookError.message : 'Unknown webhook error'
          })
          .eq('session_id', session.id);
      } catch (logError) {
        console.error('Error logging webhook failure:', logError);
      }
      
      console.log('Continuing despite webhook error - verification still completed');
    }

    console.log('✅ V1 verification process completed successfully');
    return NextResponse.json(verificationResult);

  } catch (error) {
    console.error('❌ V1 Complete Verification error:', error);
    return NextResponse.json({
      success: false,
      error: 'Verification failed',
      message: 'An unexpected error occurred during verification completion'
    }, { status: 500 });
  }
}

// GET handler for retrieving verification results
async function getHandler(
  request: NextRequest,
  context: HandlerContext,
  authResult: AuthResult
) {
  try {
    const params = await context.params;
    const sessionId = Array.isArray(params.id) ? params.id[0] : params.id;
    const organizationId = authResult.organizationId!;
    
    console.log('=== V1 Get Verification Result ===');
    console.log('Session ID:', sessionId);

    // Get session data
    const { data: session, error } = await supabaseAdmin
      .from('verification_sessions')
      .select(`
        *,
        customers(*)
      `)
      .eq('id', sessionId)
      .eq('organization_id', organizationId)
      .single();

    if (error || !session) {
      return NextResponse.json({
        success: false,
        error: 'Session not found',
        message: 'The specified verification session does not exist or does not belong to your organization'
      }, { status: 404 });
    }

    // Get customer verification result
    const customer = Array.isArray(session.customers) ? session.customers[0] : session.customers;
    
    if (!customer?.verification_result) {
      // Return same structure as original verify endpoint when pending
      return NextResponse.json({
        overall_score: 0,
        matches: {
          face_match: { score: 0, status: 'pending' },
          document_match: { score: 0, status: 'pending' },
          liveness_check: { score: 0, status: 'pending' },
          personal_info: { score: 0, status: 'pending' }
        }
      });
    }

    return NextResponse.json(customer.verification_result);

  } catch (error) {
    console.error('❌ V1 Get Verification Result error:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to retrieve verification result',
      message: 'An unexpected error occurred while retrieving verification result'
    }, { status: 500 });
  }
}

// Export the handlers wrapped with authentication
export const POST = createAuthenticatedHandler(postHandler);
export const GET = createAuthenticatedHandler(getHandler); 