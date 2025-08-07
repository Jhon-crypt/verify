import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { generateToken } from '@/lib/utils'

interface RouteParams {
  params: Promise<{ id: string }>
}

interface CustomerUpdateData {
  status: string;
  verification_level: string;
  email?: string;
  phone?: string;
  avatar_url?: string | null;
}

interface CustomerAddress {
  address_line_1: string;
  type: string;
}

interface Customer {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  date_of_birth: string;
  customer_addresses?: CustomerAddress[];
}

interface VerificationConfiguration {
  id: string;
  name: string;
  description: string;
  status: string;
  organization_id: string;
  verification_steps: any;
  required_documents: string[];
  optional_documents: string[];
  liveness_required: boolean;
  liveness_type: string;
  face_match_required: boolean;
  face_match_threshold: number;
  document_verification_enabled: boolean;
  ocr_enabled: boolean;
  session_timeout_minutes: number;
  created_at: string;
  updated_at: string;
}

interface VerificationSession {
  id: string;
  customer_id: string;
  status: string;
  result_data: any;
  verification_configurations: VerificationConfiguration;
  customers: Customer[];
}

interface PrefilledUserData {
  firstName: string;
  middleName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth: string;
  address?: string;
}

// GET - Fetch a configuration by its short ID or session token for public verification
export async function GET(request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = await params
    const email = request.nextUrl.searchParams.get('email')

    let configuration: any
    let prefilledUserData: any = null
    let sessionId: string | null = null
    let customerId: string | null = null

    // Check if this is a session token (starts with 'avs_')
    if (id.startsWith('avs_')) {
      // Handle session token - fetch session and configuration
      const { data: session, error: sessionError } = await supabaseAdmin
        .from('verification_sessions')
        .select(`
          id,
          customer_id,
          status,
          result_data,
          verification_configurations!inner(
            id,
            name,
            description,
            status,
            organization_id,
            verification_steps,
            required_documents,
            optional_documents,
            liveness_required,
            liveness_type,
            face_match_required,
            face_match_threshold,
            document_verification_enabled,
            ocr_enabled,
            session_timeout_minutes,
            created_at,
            updated_at
          ),
          customers(
            id,
            full_name,
            email,
            phone,
            date_of_birth,
            customer_addresses(
              address_line_1,
              type
            )
          )
        `)
        .eq('session_token', id)
        .single()

      if (sessionError) {
        console.error('Error fetching session:', sessionError)
        if (sessionError.code === 'PGRST116') {
          return NextResponse.json({ error: 'Verification session not found' }, { status: 404 })
        }
        return NextResponse.json({ error: 'Failed to load verification session' }, { status: 500 })
      }

      configuration = session.verification_configurations
      sessionId = session.id
      customerId = session.customer_id

      // Check if this is a standard verification with prefilled data
      const resultData = session.result_data || {}
      if ((resultData.standard === true || resultData.standard === 'true') && session.customers && Array.isArray(session.customers) && session.customers.length > 0) {
        const customer = session.customers[0]
        const primaryAddress = customer.customer_addresses?.find((addr: any) => addr.type === 'primary')?.address_line_1

        // Extract name parts from full_name
        const nameParts = customer.full_name?.split(' ') || []
        const firstName = nameParts[0] || ''
        const lastName = nameParts[nameParts.length - 1] || ''
        const middleName = nameParts.length > 2 ? nameParts.slice(1, -1).join(' ') : ''

        prefilledUserData = {
          firstName,
          middleName,
          lastName,
          email: customer.email,
          phone: customer.phone,
          dateOfBirth: customer.date_of_birth,
          address: primaryAddress
        }
      }
    } else {
      // First try to find as unique session ID
      const { data: session, error: sessionError } = await supabaseAdmin
        .from('verification_sessions')
        .select(`
          id,
          customer_id,
          status,
          result_data,
          verification_configurations!inner(
            id,
            name,
            description,
            status,
            organization_id,
            verification_steps,
            required_documents,
            optional_documents,
            liveness_required,
            liveness_type,
            face_match_required,
            face_match_threshold,
            document_verification_enabled,
            ocr_enabled,
            session_timeout_minutes,
            created_at,
            updated_at
          ),
          customers(
            id,
            full_name,
            email,
            phone,
            date_of_birth,
            customer_addresses(
              address_line_1,
              type
            )
          )
        `)
        .eq('result_data->>unique_short_id', id)
        .maybeSingle()

      if (!sessionError && session) {
        // Found as unique session ID
        configuration = session.verification_configurations
        sessionId = session.id
        customerId = session.customer_id

        // Check if this is a redirect verification with prefilled data
        const resultData = session.result_data || {}
        console.log('Session result_data:', resultData);
        
        if ((resultData.redirect === true || resultData.redirect === 'true') && resultData.user_data) {
          const userData = resultData.user_data
          console.log('Found redirect with user_data:', userData);

          prefilledUserData = {
            firstName: userData.first_name || '',
            middleName: userData.middle_name || '',
            lastName: userData.last_name || '',
            email: userData.email || '',
            phone: userData.phone || '',
            dateOfBirth: userData.date_of_birth || '',
            address: userData.address || ''
          }
          console.log('Created prefilledUserData:', prefilledUserData);
        }
      } else {
        // Not found as session, try as configuration ID
        const { data: configData, error } = await supabaseAdmin
      .from('verification_configurations')
      .select(`
        id,
        name,
        description,
        status,
        organization_id,
        verification_steps,
        required_documents,
        optional_documents,
        liveness_required,
        liveness_type,
        face_match_required,
        face_match_threshold,
        document_verification_enabled,
        ocr_enabled,
        session_timeout_minutes,
        created_at,
        updated_at
      `)
      .like('public_url', `%${id}%`)
      .eq('status', 'published') // Only allow published configurations
      .single()

    if (error) {
      console.error('Error fetching verification configuration:', error)
      if (error.code === 'PGRST116') {
        return NextResponse.json({ error: 'Verification page not found' }, { status: 404 })
      }
      return NextResponse.json({ error: 'Failed to load verification page' }, { status: 500 })
        }

        configuration = configData
        // For normal configuration links, do not return prefilled data
      }
    }

    // Transform verification_steps if it's a string
    let verificationSteps = configuration.verification_steps
    if (typeof verificationSteps === 'string') {
      try {
        verificationSteps = JSON.parse(verificationSteps)
      } catch {
        verificationSteps = {}
      }
    }

    // Handle existing customer logic only for configuration short IDs (not session tokens)
    if (!id.startsWith('avs_') && email) {
      const { data: existingCustomer } = await supabaseAdmin
        .from('customers')
        .select('id, email, phone, full_name')
        .eq('organization_id', configuration.organization_id)
        .or(
          email.match(/^\d+$/) 
            ? `phone.eq.${email},email.eq.${email}`  // If input looks like a phone number
            : `email.eq.${email},phone.eq.${email}`  // If input looks like an email
        )
        .single()

      if (existingCustomer) {
        console.log('Found existing customer:', existingCustomer.id)
        customerId = existingCustomer.id
        
                // Reset customer status for new verification and ensure consistent contact info
        const updateData: CustomerUpdateData = {
          status: 'pending',
          verification_level: 'none',
          avatar_url: null // Clear old profile picture
        }

        // If input looks like a phone number, use it as phone, otherwise as email
        if (email.match(/^\d+$/)) {
          updateData.phone = email
          if (!existingCustomer.email) {
            updateData.email = undefined // Clear any old email if this is a phone number
          }
        } else {
          updateData.email = email
          if (!existingCustomer.phone) {
            updateData.phone = undefined // Clear any old phone if this is an email
          }
        }

        const { error: updateError } = await supabaseAdmin
          .from('customers')
          .update(updateData)
          .eq('id', customerId)
        
        if (updateError) {
          console.error('Error updating existing customer status:', updateError)
          return NextResponse.json({ error: 'Failed to initialize verification' }, { status: 500 })
        }

        // Clear old verification data for fresh start
        console.log('🧹 Clearing old verification data for existing customer:', customerId);
        
        // First check what exists before deletion
        const { data: existingDocs } = await supabaseAdmin
          .from('customer_documents')
          .select('id, document_type, created_at')
          .eq('customer_id', customerId);
        
        const { data: existingLiveness } = await supabaseAdmin
          .from('liveness_checks')
          .select('id, check_type, created_at')
          .eq('customer_id', customerId);
          
        console.log('📋 Found existing data to clear:', {
          documents: existingDocs?.length || 0,
          livenessChecks: existingLiveness?.length || 0
        });
        
        // Delete existing documents
        const { error: deleteDocsError, count: docsDeleted } = await supabaseAdmin
          .from('customer_documents')
          .delete({ count: 'exact' })
          .eq('customer_id', customerId);
        
        if (deleteDocsError) {
          console.warn('❌ Failed to delete old documents:', deleteDocsError);
        } else {
          console.log('✅ Cleared old documents:', docsDeleted, 'deleted');
        }

        // Delete existing liveness checks (CASCADE will delete liveness_check_files)
        const { error: deleteLivenessError, count: livenessDeleted } = await supabaseAdmin
          .from('liveness_checks')
          .delete({ count: 'exact' })
          .eq('customer_id', customerId);
        
        if (deleteLivenessError) {
          console.warn('❌ Failed to delete old liveness checks:', deleteLivenessError);
        } else {
          console.log('✅ Cleared old liveness checks:', livenessDeleted, 'deleted');
        }
        
        console.log('🎯 Cleanup completed for customer:', customerId);
      }
    }

    // Create session only for configuration short IDs where customer exists AND no session was found
    if (!id.startsWith('avs_') && customerId && !sessionId) {
    const sessionToken = generateToken()
    const expiresAt = new Date()
    expiresAt.setMinutes(expiresAt.getMinutes() + (configuration.session_timeout_minutes || 30))

    const { data: session, error: sessionError } = await supabaseAdmin
      .from('verification_sessions')
      .insert({
        organization_id: configuration.organization_id,
        configuration_id: configuration.id,
        customer_id: customerId,
        session_token: sessionToken,
        status: 'initiated',
        expires_at: expiresAt.toISOString()
      })
      .select('id')
      .single()

    if (sessionError) {
      console.error('Error creating verification session:', sessionError)
      return NextResponse.json({ error: 'Failed to create verification session' }, { status: 500 })
    }

      sessionId = session.id
    }

    // Return configuration with prefilled data if available
    const responseData = {
      configuration: {
        ...configuration,
        verification_steps: verificationSteps,
        session_id: sessionId,
        customer_id: customerId,
        requires_customer_creation: !customerId,
        prefilled_user_data: prefilledUserData
      }
    };
    
    console.log('Returning configuration response:', JSON.stringify(responseData, null, 2));
    
    return NextResponse.json(responseData)
  } catch (error) {
    console.error('Error in verification configuration API:', error)
    return NextResponse.json({ error: 'Failed to load verification page' }, { status: 500 })
  }
} 