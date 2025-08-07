import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

interface CustomerDocument {
  id: string;
  customer_id: string;
  document_type: string;
  document_category: string;
  document_country: string;
  document_number: string | null;
  issue_date: string | null;
  expiry_date: string | null;
  issuing_authority: string | null;
  place_of_issue: string | null;
  status: string;
  verification_method: string | null;
  verification_score: number | null;
  extracted_data: Record<string, unknown> | null;
  quality_checks: Record<string, unknown> | null;
  security_checks: Record<string, unknown> | null;
  front_image_url: string | null;
  back_image_url: string | null;
  processed_at: string | null;
  verified_at: string | null;
  failure_reasons: string[] | null;
  created_at: string;
  session_id: string | null;
}

// GET /api/customers/[id] - Get detailed customer information
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    console.log('Customer ID:', id);
    
    // Get comprehensive customer data
    const { data: customer, error } = await supabaseAdmin
      .from('customers')
      .select(`
        id,
        organization_id,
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
        verification_result,
        created_at,
        updated_at,
        verified_at,
        expires_at,
        metadata,
        customer_addresses(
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
          verified_at
        ),
        verification_sessions(
          id,
          session_token,
          external_reference,
          status,
          verification_method,
          overall_score,
          started_at,
          completed_at,
          expires_at,
          result_data
        ),
        customer_verification_history(
          id,
          verification_type,
          status,
          score,
          method,
          provider,
          reference_id,
          result_data,
          failure_reasons,
          notes,
          created_at
        ),
        customer_documents(
          id,
          document_type,
          document_category,
          document_country,
          document_number,
          issue_date,
          expiry_date,
          issuing_authority,
          place_of_issue,
          status,
          verification_method,
          verification_score,
          extracted_data,
          quality_checks,
          security_checks,
          front_image_url,
          back_image_url,
          processed_at,
          verified_at,
          failure_reasons,
          created_at,
          session_id
        )
      `)
      .eq('id', id)
      .single();

    if (error) {
      console.error('Error fetching customer:', error);
      if (error.code === 'PGRST116') {
        return NextResponse.json(
          { 
            success: false,
            error: 'Customer not found',
            message: 'The specified customer does not exist'
          },
          { status: 404 }
        );
      }
      return NextResponse.json(
        { 
          success: false,
          error: 'Database error',
          message: 'Failed to fetch customer details'
        },
        { status: 500 }
      );
    }

    // Get liveness checks for this customer
    const { data: livenessChecks } = await supabaseAdmin
      .from('liveness_checks')
      .select(`
        id,
        session_id,
        check_type,
        liveness_type,
        status,
        confidence_score,
        spoof_score,
        quality_score,
        face_landmarks,
        verification_result,
        result,
        started_at,
        completed_at,
        failure_reason,
        created_at
      `)
      .eq('customer_id', id)
      .order('created_at', { ascending: false });

    // Get face matches for this customer
    const { data: faceMatches } = await supabaseAdmin
      .from('face_matches')
      .select(`
        id,
        session_id,
        document_id,
        liveness_check_id,
        match_type,
        status,
        confidence_score,
        similarity_score,
        verification_result,
        face_comparison_data,
        processed_at,
        created_at
      `)
      .eq('customer_id', id)
      .order('created_at', { ascending: false });

    // Get BVN data for this customer first
    const { data: bvnDocument, error: bvnError } = await supabaseAdmin
      .from('customer_documents')
      .select('*')
      .eq('customer_id', id)
      .eq('document_type', 'bvn')
      .single();

    console.log('BVN Query Result:', { bvnDocument, bvnError });

    // Get other documents for this customer
    const { data: documents, error: documentsError } = await supabaseAdmin
      .from('customer_documents')
      .select('*')
      .eq('customer_id', id)
      .neq('document_type', 'bvn');  // Exclude BVN as it's handled separately

    console.log('Documents Query Result:', { documents, documentsError });

    // Filter to get latest documents by type
    const latestDocuments = documents?.reduce<CustomerDocument[]>((acc: CustomerDocument[], doc: CustomerDocument) => {
      const existingDoc = acc.find(d => d.document_type === doc.document_type);
      if (!existingDoc || new Date(doc.created_at) > new Date(existingDoc.created_at)) {
        acc = acc.filter(d => d.document_type !== doc.document_type);
        acc.push(doc);
      }
      return acc;
    }, []) || [];

    console.log('Filtered documents:', latestDocuments);

    // Get center pose image from liveness checks for profile picture
    let profilePicture = customer.avatar_url;
    
    // Find the first center pose image from liveness checks
    if (livenessChecks && livenessChecks.length > 0) {
      for (const check of livenessChecks) {
        if (check.result?.images?.center) {
          profilePicture = check.result.images.center;
          console.log('Using center pose as profile picture:', profilePicture);
          break;
        }
        // Fallback to front pose if center not available
        if (check.result?.images?.front && !profilePicture) {
          profilePicture = check.result.images.front;
          console.log('Using front pose as profile picture:', profilePicture);
          break;
        }
      }
    }

    // Transform the data for frontend consumption
    const customerDetails = {
      id: customer.id,
      name: customer.full_name,
      avatar: profilePicture,
      joinedDate: new Date(customer.created_at).toLocaleDateString(),
      status: customer.status,
      phone: bvnDocument?.extracted_data?.phone_number1 || bvnDocument?.extracted_data?.phone_number || customer.phone,
      primaryEmail: customer.email,
      dateOfBirth: customer.date_of_birth,
      gender: customer.gender,
      nationality: customer.nationality,
      language: customer.language || 'English',
      timezone: customer.timezone || 'UTC',
      verificationLevel: customer.verification_level,
      overallScore: customer.overall_score,
      verifiedAt: customer.verified_at,
      externalId: customer.external_id,
      metadata: customer.metadata,
      verificationResult: customer.verification_result,
      
      // Add BVN data if available
      bvnData: bvnDocument ? {
        bvn: bvnDocument.document_number,
        ...bvnDocument.extracted_data,
        verified_at: bvnDocument.verified_at,
        status: bvnDocument.status,
        verification_score: bvnDocument.verification_score
      } : undefined,
      
      // Include only non-BVN documents in governmentData
      governmentData: latestDocuments.map(doc => ({
          id: doc.id,
          type: doc.document_type,
          documentNumber: doc.document_number,
          uploadDate: doc.created_at,
          status: doc.status,
          image: doc.front_image_url || '',
          backImage: doc.back_image_url,
          issueDate: doc.issue_date,
          expiryDate: doc.expiry_date,
          issuingAuthority: doc.issuing_authority,
          documentType: doc.document_type,
          additionalDetails: doc.extracted_data,
          verificationScore: doc.verification_score,
          extractedData: doc.extracted_data,
          qualityChecks: doc.quality_checks,
          securityChecks: doc.security_checks,
          sessionId: doc.session_id
      })),

      // Addresses
      addresses: customer.customer_addresses?.map(addr => ({
        id: addr.id,
        type: addr.type,
        address: addr.address_line_1,
        addressLine2: addr.address_line_2,
        city: addr.city,
        state: addr.state_province,
        postalCode: addr.postal_code,
        country: addr.country,
        area: addr.area,
        isVerified: addr.is_verified,
        verificationMethod: addr.verification_method,
        verifiedAt: addr.verified_at
      })) || [],

      // Verification Sessions
      verificationSessions: customer.verification_sessions?.map(session => ({
        id: session.id,
        token: session.session_token,
        externalReference: session.external_reference,
        status: session.status,
        method: session.verification_method,
        score: session.overall_score,
        startedAt: session.started_at,
        completedAt: session.completed_at,
        expiresAt: session.expires_at,
        resultData: session.result_data
      })) || [],

      // Liveness Checks
      livenessCheck: {
        status: livenessChecks?.[0]?.status || 'not_performed',
        verifiedAt: livenessChecks?.[0]?.completed_at,
        activeCheck: {
          status: livenessChecks?.find(lc => lc.liveness_type === 'active')?.status || 'not_performed',
          score: livenessChecks?.find(lc => lc.liveness_type === 'active')?.confidence_score || 0,
          qualityScore: livenessChecks?.find(lc => lc.liveness_type === 'active')?.quality_score || 0
        },
        passiveCheck: {
          status: livenessChecks?.find(lc => lc.liveness_type === 'passive')?.status || 'not_performed',
          score: livenessChecks?.find(lc => lc.liveness_type === 'passive')?.confidence_score || 0,
          qualityScore: livenessChecks?.find(lc => lc.liveness_type === 'passive')?.quality_score || 0
        },
        checks: livenessChecks?.map(check => ({
          ...check,
          images: check.result?.images || {}
        })) || []
      },

      // Face Matches
      faceMatches: faceMatches?.map(match => ({
        id: match.id,
        type: match.match_type,
        status: match.status,
        confidenceScore: match.confidence_score,
        similarityScore: match.similarity_score,
        result: match.verification_result,
        processedAt: match.processed_at,
        createdAt: match.created_at
      })) || [],

      // Verification History
      verificationHistory: customer.customer_verification_history?.map(history => ({
        id: history.id,
        type: history.verification_type,
        status: history.status,
        score: history.score,
        method: history.method,
        provider: history.provider,
        referenceId: history.reference_id,
        resultData: history.result_data,
        failureReasons: history.failure_reasons,
        notes: history.notes,
        createdAt: history.created_at
      })) || []
    };

    // Log BVN data for debugging
    if (customerDetails.bvnData) {
      console.log('Customer Details BVN Data:', JSON.stringify(customerDetails.bvnData, null, 2));
    }

    return NextResponse.json({
      success: true,
      customer: customerDetails
    });

  } catch (error) {
    console.error('Get customer details error:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Internal server error',
        message: 'An error occurred while fetching customer details'
      },
      { status: 500 }
    );
  }
} 