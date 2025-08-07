import { NextRequest, NextResponse } from 'next/server'
import { supabase, supabaseAdmin } from '@/lib/supabase'
import jwt from 'jsonwebtoken'
import Logger from '@/lib/logger'

interface LoginRequest {
  email: string
  password: string
}

interface LoginResponse {
  success: boolean
  message?: string
  error?: string
  data?: {
    user: {
      id: string
      email: string
      full_name: string
      role: string
      organization_id: string
    }
    organization: {
      id: string
      business_name: string
      status: string
    }
    token: string
  }
}

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  let statusCode = 200;
  let error: string | undefined;
  let organizationId: string | undefined;
  let userId: string | undefined;

  try {
    const body: LoginRequest = await request.json()
    const { email, password } = body

    // Log login attempt
    await Logger.logActivity({
      actorType: 'user',
      action: 'login_attempt',
      resourceType: 'authentication',
      eventType: 'authentication',
      eventCategory: 'security',
      severity: 'info',
      title: 'Login Attempt',
      description: `Login attempt for email: ${email}`,
      context: { email },
      ...Logger.getRequestInfo(request),
      status: 'started'
    });

    // Validate required fields
    if (!email || !password) {
      statusCode = 400;
      error = 'Email and password are required';
      
      await Logger.logSecurity({
        eventType: 'authentication_failure',
        eventSubtype: 'validation_error',
        severity: 'medium',
        description: 'Login attempt with missing credentials',
        details: { missingEmail: !email, missingPassword: !password },
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({
        success: false,
        error
      } as LoginResponse, { status: statusCode })
    }

    // Authenticate with Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password
    })

    if (authError || !authData.user) {
      statusCode = 401;
      error = 'Invalid email or password';

      await Logger.logSecurity({
        eventType: 'authentication_failure',
        eventSubtype: 'invalid_credentials',
        severity: 'medium',
        description: 'Login attempt with invalid credentials',
        details: { 
          email, 
          errorCode: authError?.code,
          errorMessage: authError?.message 
        },
        riskScore: 5,
        riskFactors: 'Invalid login credentials',
        actionTaken: 'Login blocked',
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({
        success: false,
        error
      } as LoginResponse, { status: statusCode })
    }

    userId = authData.user.id;
    organizationId = authData.user.user_metadata?.organization_id;

    // Check if email is verified
    if (!authData.user.email_confirmed_at) {
      statusCode = 403;
      error = 'Please verify your email address before logging in.';
      
      await Logger.logSecurity({
        organizationId,
        eventType: 'authentication_blocked',
        eventSubtype: 'unverified_email',
        severity: 'medium',
        userId: authData.user.id,
        description: 'Login attempt with unverified email',
        details: { email },
        riskScore: 4,
        riskFactors: 'Email address not verified',
        actionTaken: 'Login blocked',
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({
        success: false,
        error
      } as LoginResponse, { status: statusCode })
    }

    // Get organization details if organization_id exists
    let organization = null;
    if (organizationId) {
      const { data: orgData, error: orgError } = await supabaseAdmin
        .from('organizations')
        .select('id, business_name, status')
        .eq('id', organizationId)
        .single()

      if (orgError) {
        console.error('Organization lookup error:', orgError)
      } else {
        organization = orgData;
      }
    }

    // Generate JWT token
    const jwtSecret = process.env.JWT_SECRET || 'fallback-secret-key'
    const token = jwt.sign(
      {
        userId: authData.user.id,
        email: authData.user.email,
        organizationId,
        role: authData.user.user_metadata?.role || 'merchant'
      },
      jwtSecret,
      { expiresIn: '7d' }
    )

    // Log successful login
    await Logger.logActivity({
      organizationId,
      userId: authData.user.id,
      actorType: 'user',
      actorName: authData.user.user_metadata?.full_name,
      action: 'login',
      resourceType: 'authentication',
      resourceId: authData.user.id,
      resourceName: authData.user.user_metadata?.full_name,
      eventType: 'authentication',
      eventCategory: 'security',
      severity: 'info',
      title: 'User Login Successful',
      description: `User ${authData.user.user_metadata?.full_name} (${authData.user.email}) logged in successfully`,
      context: {
        userRole: authData.user.user_metadata?.role || 'merchant',
        organizationName: organization?.business_name,
        tokenExpiry: '7d'
      },
      ...Logger.getRequestInfo(request),
      status: 'completed'
    });

    await Logger.logSecurity({
      organizationId,
      eventType: 'authentication_success',
      eventSubtype: 'login',
      severity: 'low',
      userId: authData.user.id,
      description: 'User successfully authenticated',
      details: {
        email: authData.user.email,
        role: authData.user.user_metadata?.role || 'merchant',
        tokenGenerated: true
      },
      riskScore: 1,
      ...Logger.getRequestInfo(request)
    });

    const durationMs = Date.now() - startTime;

    // Log API access and performance
    await Logger.logApiAccess(
      request,
      '/api/auth/login',
      'POST',
      statusCode,
      durationMs,
      organizationId,
      userId
    );

    return NextResponse.json({
      success: true,
      message: 'Login successful',
      data: {
        user: {
          id: authData.user.id,
          email: authData.user.email,
          full_name: authData.user.user_metadata?.full_name || '',
          role: authData.user.user_metadata?.role || 'merchant',
          organization_id: organizationId || ''
        },
        organization: organization ? {
          id: organization.id,
          business_name: organization.business_name,
          status: organization.status
        } : null,
        token
      }
    } as LoginResponse, { status: 200 })

  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('Login error:', err);

    // Log the error
    await Logger.logError({
      organizationId,
      errorType: 'authentication_error',
      errorMessage: error,
      component: 'auth',
      operation: 'login',
      userId,
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      '/api/auth/login',
      'POST',
      statusCode,
      durationMs,
      organizationId,
      userId,
      error
    );

    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    } as LoginResponse, { status: 500 })
  }
} 