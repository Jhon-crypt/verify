import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { v4 as uuidv4 } from 'uuid'
import Logger from '@/lib/logger'

export async function POST(request: NextRequest) {
  try {
    const { personal, business } = await request.json()
    
    // Validate required fields
    if (!personal.firstName || !personal.lastName || !personal.email || 
        !personal.password || !business.businessName) {
      return NextResponse.json({
        success: false,
        error: 'Missing required fields'
      }, { status: 400 })
    }

    // Check for duplicate email
    const { data: existingUser, error: userCheckError } = await supabaseAdmin
      .from('organizations')
      .select('id, business_name, business_email')
      .eq('business_email', personal.email)
      .limit(1)

    if (!userCheckError && existingUser && existingUser.length > 0) {
      await Logger.logSecurity({
        eventType: 'signup_failure',
        eventSubtype: 'duplicate_email',
        severity: 'medium',
        description: 'Attempt to register with existing business email',
        details: { 
          email: personal.email,
          existingBusinessName: existingUser[0].business_name
        },
        riskScore: 5,
        riskFactors: 'Duplicate business email registration attempt',
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({
        success: false,
        error: 'This email address is already registered to another business'
      }, { status: 409 })
    }

    // Check for duplicate business name
    const { data: existingBusiness, error: businessCheckError } = await supabaseAdmin
      .from('organizations')
      .select('id, business_name, business_email')
      .eq('business_name', business.businessName)
      .limit(1)

    if (!businessCheckError && existingBusiness && existingBusiness.length > 0) {
      await Logger.logSecurity({
        eventType: 'signup_failure',
        eventSubtype: 'duplicate_business_name',
        severity: 'medium',
        description: 'Attempt to register with existing business name',
        details: { 
          businessName: business.businessName,
          existingBusinessEmail: existingBusiness[0].business_email
        },
        riskScore: 5,
        riskFactors: 'Duplicate business name registration attempt',
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({
        success: false,
        error: 'A business with this name is already registered'
      }, { status: 409 })
    }

    // Create organization
    const organizationId = uuidv4()
    
    const { error: orgError } = await supabaseAdmin
      .from('organizations')
      .insert({
        id: organizationId,
        business_name: business.businessName,
        business_type: business.businessType,
        industry_category: business.industryCategory,
        business_description: business.businessDescription,
        registration_number: business.registrationNumber,
        tax_id: business.taxId,
        country: personal.country,
        state_province: business.stateProvince,
        city: business.city,
        business_address: business.businessAddress,
        postal_code: business.postalCode,
        business_phone: business.businessPhone || personal.phone,
        business_email: business.businessEmail || personal.email,
        website: business.website,
        status: 'pending_verification',
        business_verification_status: 'pending',
        risk_level: 'low',
        compliance_status: 'pending'
      })

    if (orgError) {
      throw new Error(`Failed to create business profile: ${orgError.message}`);
    }

    return NextResponse.json({
      success: true,
      organizationId
    })

  } catch (error) {
    console.error('Prepare signup error:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
} 