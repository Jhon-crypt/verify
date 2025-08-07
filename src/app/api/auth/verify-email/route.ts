import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import Logger from '@/lib/logger'

export async function POST(request: NextRequest) {
  const startTime = Date.now();
  let statusCode = 200;
  let error: string | undefined;
  let organizationId: string | undefined;
  let userId: string | undefined;

  try {
    const { token, type } = await request.json()

    // Log email verification attempt
    await Logger.logActivity({
      actorType: 'user',
      action: 'email_verification_attempt',
      resourceType: 'authentication',
      eventType: 'email_verification',
      eventCategory: 'authentication',
      severity: 'info',
      title: 'Email Verification Attempt',
      description: 'User attempting to verify email address',
      context: { 
        hasToken: !!token,
        verificationType: type || 'email'
      },
      ...Logger.getRequestInfo(request),
      status: 'started'
    });

    if (!token) {
      statusCode = 400;
      error = 'Verification token is required';

      await Logger.logSecurity({
        eventType: 'email_verification_failure',
        eventSubtype: 'missing_token',
        severity: 'medium',
        description: 'Email verification attempt without token',
        details: { missingToken: true },
        riskScore: 4,
        riskFactors: 'Missing verification token',
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({
        success: false,
        error
      }, { status: statusCode })
    }

    // Verify the email using Supabase Auth
    const { data, error: verifyError } = await supabaseAdmin.auth.verifyOtp({
      token_hash: token,
      type: type || 'email'
    })

    if (verifyError) {
      statusCode = 400;
      error = 'Invalid or expired verification token';

      await Logger.logSecurity({
        eventType: 'email_verification_failure',
        eventSubtype: 'invalid_token',
        severity: 'high',
        description: 'Email verification failed with invalid or expired token',
        details: { 
          errorCode: verifyError.code,
          errorMessage: verifyError.message
        },
        riskScore: 6,
        riskFactors: 'Invalid or expired verification token',
        ...Logger.getRequestInfo(request)
      });

      console.error('Email verification error:', verifyError)
      return NextResponse.json({
        success: false,
        error
      }, { status: statusCode })
    }

    if (data.user) {
      organizationId = data.user.user_metadata?.organization_id;
      userId = data.user.user_metadata?.user_id;

      // Update user verification status in our custom users table
      const { error: updateError } = await supabaseAdmin
        .from('users')
        .update({
          email_verified_at: new Date().toISOString(),
          status: 'active'
        })
        .eq('email', data.user.email)

      if (updateError) {
        console.error('User update error:', updateError)
        await Logger.logError({
          organizationId,
          errorType: 'user_update_error',
          errorMessage: `Failed to update user verification status: ${updateError.message}`,
          component: 'auth',
          operation: 'verify_email',
          userId,
          inputData: { email: data.user.email },
          ...Logger.getRequestInfo(request)
        });
      }

      // Update signup process tracking
      const { error: signupUpdateError } = await supabaseAdmin
        .from('business_signup_process')
        .update({
          email_verification_completed: true,
          signup_completed: true,
          signup_completed_at: new Date().toISOString()
        })
        .eq('merchant_user_id', userId)

      if (signupUpdateError) {
        console.error('Signup process update error:', signupUpdateError)
        await Logger.logError({
          organizationId,
          errorType: 'signup_tracking_error',
          errorMessage: `Failed to update signup process: ${signupUpdateError.message}`,
          component: 'auth',
          operation: 'verify_email_signup_tracking',
          userId,
          ...Logger.getRequestInfo(request)
        });
      }

      // Log successful email verification
      await Logger.logActivity({
        organizationId,
        userId,
        actorType: 'user',
        action: 'email_verified',
        resourceType: 'user',
        resourceId: userId,
        eventType: 'email_verification',
        eventCategory: 'authentication',
        severity: 'info',
        title: 'Email Verification Successful',
        description: 'User email address verified successfully',
        context: {
          email: data.user.email,
          userId,
          organizationId,
          signupCompleted: !signupUpdateError
        },
        ...Logger.getRequestInfo(request),
        status: 'completed'
      });

      await Logger.logSecurity({
        organizationId,
        eventType: 'email_verification_success',
        eventSubtype: 'account_activation',
        severity: 'low',
        userId,
        description: 'User email successfully verified and account activated',
        details: {
          email: data.user.email,
          accountActivated: true,
          signupCompleted: !signupUpdateError
        },
        riskScore: 1,
        ...Logger.getRequestInfo(request)
      });

      const durationMs = Date.now() - startTime;

      // Log API access and performance
      await Logger.logApiAccess(
        request,
        '/api/auth/verify-email',
        'POST',
        statusCode,
        durationMs,
        organizationId,
        userId
      );

      return NextResponse.json({
        success: true,
        message: 'Email verified successfully',
        user: {
          id: data.user.id,
          email: data.user.email,
          verified: true
        }
      })
    }

    statusCode = 400;
    error = 'Verification failed';

    await Logger.logSecurity({
      eventType: 'email_verification_failure',
      eventSubtype: 'verification_failed',
      severity: 'medium',
      description: 'Email verification failed - no user data returned',
      details: { hasUserData: !!data.user },
      riskScore: 5,
      riskFactors: 'Email verification process failed',
      ...Logger.getRequestInfo(request)
    });

    return NextResponse.json({
      success: false,
      error
    }, { status: statusCode })

  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;
    
    console.error('Email verification error:', err);

    await Logger.logError({
      organizationId,
      errorType: 'email_verification_error',
      errorMessage: error,
      component: 'auth',
      operation: 'verify_email',
      userId,
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      '/api/auth/verify-email',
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
    }, { status: 500 })
  }
} 