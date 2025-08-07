import { NextRequest, NextResponse } from 'next/server';
import { MailtrapClient } from 'mailtrap';
import { supabaseAdmin } from '@/lib/supabase';
import { createAuthenticatedHandler } from '../../../../middleware/auth';

const client = new MailtrapClient({ 
  token: process.env.MAILTRAP_TOKEN || '' 
});

const SENDER_EMAIL = process.env.MAILTRAP_SENDER_EMAIL || 'noreply@autoverify.com';

interface HandlerContext {
  params: Promise<{ [key: string]: string | string[] }>;
}

interface AuthResult {
  isValid: boolean;
  organizationId?: string;
  apiKeyId?: string;
  error?: string;
}

interface ValidationResult {
  session: {
    id: string;
    customer_id: string;
    organization_id: string;
    status: string;
  };
}

interface ValidationError {
  error: string;
  message: string;
  status: number;
}

const allowedMethods = ['POST'];

// Helper function to validate session
async function validateSession(sessionId: string, organizationId: string): Promise<ValidationResult | ValidationError> {

  const { data: session, error: sessionError } = await supabaseAdmin
    .from('verification_sessions')
    .select('id, customer_id, organization_id, status')
    .eq('id', sessionId)
    .eq('organization_id', organizationId)
    .single();

  if (sessionError || !session) {
    return {
      error: 'Session not found',
      message: 'Invalid session ID or session does not belong to your organization',
      status: 404
    };
  }

  return { session };
}

// Helper function to generate OTP
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// Helper function for unsupported methods
function handleUnsupportedMethod() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405, headers: { Allow: allowedMethods.join(', ') } }
  );
}

// GET handler (not allowed)
export async function GET() {
  return handleUnsupportedMethod();
}

// PUT handler (not allowed)
export async function PUT() {
  return handleUnsupportedMethod();
}

// DELETE handler (not allowed)
export async function DELETE() {
  return handleUnsupportedMethod();
}

// PATCH handler (not allowed)  
export async function PATCH() {
  return handleUnsupportedMethod();
}

// POST handler for email verification
async function postHandler(
  request: NextRequest,
  context: HandlerContext,
  authResult: AuthResult
) {
  try {
    const params = await context.params;
    const sessionId = Array.isArray(params.id) ? params.id[0] : params.id;
    const organizationId = authResult.organizationId!;
    
    console.log('=== Email Verification V1 API Started ===');
    console.log('Session ID:', sessionId);
    console.log('Organization ID:', organizationId);

    // Validate session
    const validation = await validateSession(sessionId, organizationId);
    if ('error' in validation) {
      console.error('Session validation failed:', validation);
      return NextResponse.json({ 
        success: false,
        error: validation.error, 
        message: validation.message 
      }, { status: validation.status });
    }

    // Session is validated, no need to use it further

    // Check if session has a configuration
    const { data: sessionConfig } = await supabaseAdmin
      .from('verification_sessions')
      .select('configuration_id')
      .eq('id', sessionId)
      .single();

    if (!sessionConfig?.configuration_id) {
      return NextResponse.json({
        success: false,
        error: 'Configuration required',
        message: 'This session requires a verification configuration for email verification'
      }, { status: 400 });
    }

    // Load the configuration
    const { data: configuration, error: configError } = await supabaseAdmin
      .from('verification_configurations')
      .select('verification_steps')
      .eq('id', sessionConfig.configuration_id)
      .single();

    if (configError || !configuration) {
      return NextResponse.json({
        success: false,
        error: 'Configuration not found',
        message: 'Unable to load verification configuration'
      }, { status: 404 });
    }

    // Check if email verification is enabled in configuration
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let verificationSteps = configuration.verification_steps as any;
    
    // Parse JSON string if needed
    if (typeof verificationSteps === 'string') {
      try {
        verificationSteps = JSON.parse(verificationSteps);
      } catch (error) {
        console.error('Failed to parse verification_steps JSON:', error);
        return NextResponse.json({
          success: false,
          error: 'Configuration error',
          message: 'Invalid configuration format'
        }, { status: 500 });
      }
    }
    
    const emailEnabled = verificationSteps?.verification_fields?.email === true;

    if (!emailEnabled) {
      return NextResponse.json({
        success: false,
        error: 'Email verification not enabled',
        message: 'Email verification is not enabled for this verification configuration'
      }, { status: 400 });
    }

    // Get request body
    const body = await request.json();
    const { email, otp, action } = body;

    // Handle different actions
    if (action === 'send_otp') {
      // Send OTP action
      if (!email) {
        return NextResponse.json({
          success: false,
          error: 'Email required',
          message: 'Email address is required to send OTP'
        }, { status: 400 });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return NextResponse.json({
          success: false,
          error: 'Invalid email format',
          message: 'Please provide a valid email address'
        }, { status: 400 });
      }

      // Check if Mailtrap is configured
      if (!process.env.MAILTRAP_TOKEN) {
        return NextResponse.json({
          success: false,
          error: 'Email service not configured',
          message: 'Email verification service is not properly configured'
        }, { status: 500 });
      }

      // Generate OTP
      const otpCode = generateOTP();
      
      // Get user's IP address and user agent
      const forwardedFor = request.headers.get('x-forwarded-for');
      const realIP = request.headers.get('x-real-ip');
      const ipAddress = forwardedFor?.split(',')[0] || realIP || 'unknown';
      const userAgent = request.headers.get('user-agent') || 'unknown';

      // First, clean up any existing pending OTP for this email/session
      await supabaseAdmin
        .from('email_otp')
        .update({ status: 'expired' })
        .eq('email', email)
        .eq('session_id', sessionId)
        .eq('status', 'pending');

      // Store new OTP in database
      const { error: dbError } = await supabaseAdmin
        .from('email_otp')
        .insert({
          email,
          otp_code: otpCode,
          session_id: sessionId,
          ip_address: ipAddress,
          user_agent: userAgent,
          expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString() // 10 minutes
        });

      if (dbError) {
        console.error('Database error:', dbError);
        return NextResponse.json({
          success: false,
          error: 'Failed to store OTP',
          message: 'Unable to generate OTP. Please try again.'
        }, { status: 500 });
      }

      // Send email via Mailtrap using MailtrapClient
      try {
        const emailHtml = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9fafb;">
            <div style="background-color: white; padding: 40px; border-radius: 12px; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
              <!-- Header with Logo -->
              <div style="text-align: center; margin-bottom: 32px;">
                <div style="display: inline-flex; align-items: center; gap: 8px;">
                  <span style="font-size: 24px; font-weight: 700; color: #1f2937;">AutoVerify</span>
                </div>
              </div>
              
              <!-- Email Verification Title -->
              <h1 style="color: #6366F1; font-size: 28px; font-weight: 600; text-align: center; margin-bottom: 16px;">
                Email Verification Required
              </h1>
              
              <p style="color: #374151; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
                Hello,
              </p>
              
              <p style="color: #374151; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
                Please use the verification code below to complete your verification process:
              </p>
              
              <!-- OTP Code Display -->
              <div style="background-color: #f8fafc; padding: 24px; border-radius: 8px; margin-bottom: 32px; text-align: center; border: 2px solid #e2e8f0;">
                <p style="color: #475569; font-size: 14px; margin-bottom: 12px;">Verification Code</p>
                <div style="color: #1e293b; font-size: 24px; font-weight: 600; margin: 0; letter-spacing: 4px; font-family: monospace;">
                  ${otpCode}
                </div>
                <p style="color: #64748b; font-size: 12px; margin: 12px 0 0 0;">
                  Valid for 10 minutes
                </p>
              </div>
              
              <p style="color: #374151; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
                Enter this code in the verification form to proceed. If you did not request this verification, please disregard this message.
              </p>
              
              <!-- Footer -->
              <div style="border-top: 1px solid #e5e7eb; padding-top: 24px; text-align: center;">
                <p style="color: #6b7280; font-size: 12px; line-height: 1.5; margin: 0;">
                  This is an automated message from AutoVerify.<br>
                  For assistance, contact support at support@autoverify.com
                </p>
                <div style="margin-top: 16px; color: #6b7280; font-size: 11px;">
                  <p style="margin: 0;">AutoVerify</p>
                  <p style="margin: 0;">Martian Land</p>
                  <p style="margin: 0;">Outer space</p>
                </div>
                <p style="color: #6b7280; font-size: 12px; margin-top: 16px;">
                  © 2025 AutoVerify. All rights reserved.
                </p>
              </div>
            </div>
          </div>
        `;

        await client.send({
          from: { name: 'AutoVerify', email: SENDER_EMAIL },
          to: [{ email }],
          subject: 'Complete your email verification',
          html: emailHtml,
          category: 'transactional',
          text: `Hello,\n\nPlease use this verification code to complete your verification: ${otpCode}\n\nThis code is valid for 10 minutes.\n\nIf you did not request this verification, please disregard this message.\n\nBest regards,\nAutoVerify Team`
        });

        console.log('✅ Email sent successfully via MailtrapClient');

        return NextResponse.json({
          success: true,
          message: 'Verification code sent to your email address',
          data: {
            email: email,
            expires_in: 600 // 10 minutes in seconds
          }
        });

      } catch (emailError) {
        console.error('Email sending error:', emailError);
        return NextResponse.json({
          success: false,
          error: 'Failed to send email',
          message: 'Unable to send verification email. Please try again.'
        }, { status: 500 });
      }

    } else if (action === 'verify_otp') {
      // Verify OTP action
      if (!email || !otp) {
        return NextResponse.json({
          success: false,
          error: 'Email and OTP required',
          message: 'Both email and OTP are required for verification'
        }, { status: 400 });
      }

      // Validate OTP format (6 digits)
      if (!/^\d{6}$/.test(otp)) {
        return NextResponse.json({
          success: false,
          error: 'Invalid OTP format',
          message: 'OTP must be exactly 6 digits'
        }, { status: 400 });
      }

      // Clean up expired OTPs first
      await supabaseAdmin
        .from('email_otp')
        .update({ status: 'expired' })
        .eq('status', 'pending')
        .lt('expires_at', new Date().toISOString());

      // Find the OTP record
      const { data: otpRecord, error: fetchError } = await supabaseAdmin
        .from('email_otp')
        .select('*')
        .eq('email', email)
        .eq('session_id', sessionId)
        .eq('otp_code', otp)
        .eq('status', 'pending')
        .single();

      if (fetchError || !otpRecord) {
        // Increment attempts for any pending OTP for this email/session
        await supabaseAdmin
          .from('email_otp')
          .update({ 
            attempts: supabaseAdmin.rpc('increment', { x: 1 }),
          })
          .eq('email', email)
          .eq('session_id', sessionId)
          .eq('status', 'pending');

        return NextResponse.json({
          success: false,
          error: 'Invalid or expired OTP',
          message: 'The verification code is invalid or has expired'
        }, { status: 400 });
      }

      // Check if OTP has expired
      if (new Date(otpRecord.expires_at) < new Date()) {
        await supabaseAdmin
          .from('email_otp')
          .update({ status: 'expired' })
          .eq('id', otpRecord.id);

        return NextResponse.json({
          success: false,
          error: 'OTP expired',
          message: 'The verification code has expired. Please request a new one.'
        }, { status: 400 });
      }

      // Check if max attempts exceeded
      if (otpRecord.attempts >= otpRecord.max_attempts) {
        await supabaseAdmin
          .from('email_otp')
          .update({ status: 'failed' })
          .eq('id', otpRecord.id);

        return NextResponse.json({
          success: false,
          error: 'Maximum attempts exceeded',
          message: 'Maximum verification attempts exceeded. Please request a new code.'
        }, { status: 400 });
      }

      // Mark OTP as verified
      await supabaseAdmin
        .from('email_otp')
        .update({ 
          status: 'verified',
          verified_at: new Date().toISOString()
        })
        .eq('id', otpRecord.id);

      return NextResponse.json({
        success: true,
        message: 'Email verified successfully',
        data: {
          email: email,
          verified_at: new Date().toISOString()
        }
      });

    } else {
      return NextResponse.json({
        success: false,
        error: 'Invalid action',
        message: 'Action must be either "send_otp" or "verify_otp"'
      }, { status: 400 });
    }

  } catch (error) {
    console.error('❌ Email verification V1 API error:', error);
    return NextResponse.json({
      success: false,
      error: 'Email verification failed',
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    }, { status: 500 });
  }
}

// Export authenticated handler
export const POST = createAuthenticatedHandler(postHandler); 