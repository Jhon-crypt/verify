import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getUserFromRequest, createUnauthorizedResponse } from '@/lib/auth-utils'
import Logger from '@/lib/logger'

export async function GET(request: NextRequest) {
  const startTime = Date.now();
  let error: string | undefined;
  let organizationId: string | undefined;

  try {
    // Extract user and organization from authentication
    const user = await getUserFromRequest(request)
    if (!user) {
      return createUnauthorizedResponse('Authentication required to access settings')
    }

    organizationId = user.organizationId

    // Fetch organization data with additional merchant fields
    const { data: organization, error: orgError } = await supabaseAdmin
      .from('organizations')
      .select(`
        id,
        business_name,
        business_type,
        industry_category,
        business_description,
        registration_number,
        tax_id,
        country,
        state_province,
        city,
        business_address,
        postal_code,
        business_phone,
        business_email,
        website,
        business_verification_status,
        status,
        business_logo_url,
        brand_color,
        timezone,
        currency,
        payment_threshold,
        wallet_balance,
        created_at,
        updated_at
      `)
      .eq('id', organizationId)
      .single()

    if (orgError) {
      throw new Error(`Failed to fetch organization data: ${orgError.message}`)
    }

    // Fetch user data with additional merchant fields
    const { data: userData, error: userError } = await supabaseAdmin
      .from('users')
      .select(`
        id,
        full_name,
        email,
        phone,
        job_title,
        role,
        is_business_owner,
        avatar_url,
        preferences,
        notification_settings,
        two_factor_enabled,
        last_login_at,
        created_at,
        updated_at
      `)
      .eq('id', user.userId)
      .single()

    if (userError) {
      throw new Error(`Failed to fetch user data: ${userError.message}`)
    }

    const durationMs = Date.now() - startTime;

    // Log successful settings access
    await Logger.logActivity({
      organizationId,
      userId: user.userId,
      actorType: 'user',
      action: 'read',
      resourceType: 'organization_settings',
      eventType: 'settings_accessed',
      eventCategory: 'settings',
      severity: 'info',
      title: 'Settings Accessed',
      description: 'User accessed organization settings page',
      context: { organizationId, userId: user.userId },
      ...Logger.getRequestInfo(request),
      durationMs
    });

    return NextResponse.json({
      success: true,
      data: {
        organization,
        user: userData
      }
    })

  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    
    console.error('Error in settings API:', err);

    await Logger.logError({
      organizationId,
      errorType: 'settings_api_error',
      errorMessage: error,
      component: 'settings',
      operation: 'fetch_settings',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const startTime = Date.now();
  let error: string | undefined;
  let organizationId: string | undefined;

  try {
    // Extract user and organization from authentication
    const user = await getUserFromRequest(request)
    if (!user) {
      return createUnauthorizedResponse('Authentication required to update settings')
    }

    organizationId = user.organizationId

    const body = await request.json()
    const { organization: orgData, user: userData } = body

    // Update organization data with additional merchant fields
    const { data: updatedOrg, error: orgError } = await supabaseAdmin
      .from('organizations')
      .update({
        business_name: orgData.business_name,
        business_type: orgData.business_type,
        industry_category: orgData.industry_category,
        business_description: orgData.business_description,
        registration_number: orgData.registration_number,
        tax_id: orgData.tax_id,
        country: orgData.country,
        state_province: orgData.state_province,
        city: orgData.city,
        business_address: orgData.business_address,
        postal_code: orgData.postal_code,
        business_phone: orgData.business_phone,
        business_email: orgData.business_email,
        website: orgData.website,
        business_logo_url: orgData.business_logo_url,
        brand_color: orgData.brand_color,
        timezone: orgData.timezone,
        currency: orgData.currency,
        payment_threshold: orgData.payment_threshold,
        updated_at: new Date().toISOString()
      })
      .eq('id', organizationId)
      .select()
      .single()

    if (orgError) {
      throw new Error(`Failed to update organization: ${orgError.message}`)
    }

    // Update user data with additional merchant fields
    const { data: updatedUser, error: userError } = await supabaseAdmin
      .from('users')
      .update({
        full_name: userData.full_name,
        phone: userData.phone,
        job_title: userData.job_title,
        avatar_url: userData.avatar_url,
        preferences: userData.preferences,
        notification_settings: userData.notification_settings,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.userId)
      .select()
      .single()

    if (userError) {
      throw new Error(`Failed to update user: ${userError.message}`)
    }

    const durationMs = Date.now() - startTime;

    // Log successful settings update
    await Logger.logActivity({
      organizationId,
      userId: user.userId,
      actorType: 'user',
      action: 'update',
      resourceType: 'organization_settings',
      eventType: 'settings_updated',
      eventCategory: 'settings',
      severity: 'info',
      title: 'Settings Updated',
      description: 'User updated organization and profile settings',
      context: { 
        organizationId, 
        userId: user.userId,
        updatedFields: {
          organization: Object.keys(orgData),
          user: Object.keys(userData)
        }
      },
      ...Logger.getRequestInfo(request),
      durationMs
    });

    return NextResponse.json({
      success: true,
      message: 'Settings updated successfully',
      data: {
        organization: updatedOrg,
        user: updatedUser
      }
    })

  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    
    console.error('Error updating settings:', err);

    await Logger.logError({
      organizationId,
      errorType: 'settings_update_error',
      errorMessage: error,
      component: 'settings',
      operation: 'update_settings',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    return NextResponse.json(
      { success: false, message: 'Failed to update settings' },
      { status: 500 }
    );
  }
} 