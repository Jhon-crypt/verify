import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import Logger from '@/lib/logger'

export async function POST(request: NextRequest) {
  try {
    const { userId, organizationId, personal, business, signupSource } = await request.json()

    if (!userId || !organizationId) {
      return NextResponse.json({
        success: false,
        error: 'Missing userId or organizationId'
      }, { status: 400 })
    }

    // Create record in users table (required by business_signup_process foreign key)
    const { error: userError } = await supabaseAdmin
      .from('users')
      .insert({
        id: userId, // Use same ID as auth.users
        organization_id: organizationId,
        email: personal.email,
        password_hash: 'managed_by_supabase_auth', // Placeholder since we use Supabase auth
        full_name: `${personal.firstName} ${personal.lastName}`,
        phone: personal.phone,
        role: 'merchant',
        is_business_owner: true,
        status: 'pending', // Will be updated to 'active' after email verification
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })

    if (userError) {
      console.error('User creation error:', userError)
      throw new Error(`Failed to create user record: ${userError.message}`);
    }

    // Create user profile record
    const { error: profileError } = await supabaseAdmin
      .from('user_profiles')
      .insert({
        id: userId,
        organization_id: organizationId,
        role: 'merchant',
        is_business_owner: true,
        phone: personal.phone,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })

    if (profileError) {
      console.error('User profile creation error:', profileError)
      // Continue anyway as this is not critical for signup
    }

    // Create signup process tracking
    const { error: signupError } = await supabaseAdmin
      .from('business_signup_process')
      .insert({
        organization_id: organizationId,
        merchant_user_id: userId,
        business_info_completed: true,
        merchant_info_completed: true,
        email_verification_completed: false,
        phone_verification_completed: false,
        documents_submitted: false,
        business_verification_completed: false,
        signup_completed: false,
        signup_source: signupSource || 'website',
        signup_ip_address: Logger.getRequestInfo(request).ipAddress,
        signup_user_agent: Logger.getRequestInfo(request).userAgent,
        signup_started_at: new Date().toISOString(),
        business_verification_requested_at: new Date().toISOString()
      })

    if (signupError) {
      console.error('Signup tracking error:', signupError)
      // Continue anyway as this is not critical
    }

    // Log successful signup completion
    await Logger.logActivity({
      organizationId,
      userId,
      actorType: 'user',
      actorName: `${personal.firstName} ${personal.lastName}`,
      action: 'signup',
      resourceType: 'account',
      resourceId: userId,
      resourceName: `${personal.firstName} ${personal.lastName}`,
      eventType: 'account_created',
      eventCategory: 'authentication',
      severity: 'info',
      title: 'Account Created Successfully',
      description: `New merchant account created for ${business.businessName}`,
      context: {
        business_name: business.businessName,
        industry: business.industryCategory,
        country: personal.country,
        signupSource: signupSource || 'website',
        userId,
        organizationId
      },
      ...Logger.getRequestInfo(request),
      status: 'completed'
    });

    return NextResponse.json({
      success: true,
      message: 'Account created successfully! Please check your email for verification.',
      organizationId,
      userId,
      verificationEmailSent: true
    })

  } catch (error) {
    console.error('Complete signup error:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
} 