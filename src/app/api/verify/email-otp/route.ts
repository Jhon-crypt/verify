import { NextRequest, NextResponse } from 'next/server';
import { MailtrapClient } from 'mailtrap';
import { supabaseAdmin } from '@/lib/supabase';

const client = new MailtrapClient({ 
  token: process.env.MAILTRAP_TOKEN || '' 
});

const SENDER_EMAIL = process.env.MAILTRAP_SENDER_EMAIL || 'noreply@autoverify.com';

// Generate a 6-digit OTP
function generateOTP(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

// POST /api/verify/email-otp - Send OTP email
export async function POST(request: NextRequest) {
  try {
    const { email, sessionId } = await request.json();

    if (!email || !sessionId) {
      return NextResponse.json({
        success: false,
        error: 'Email and session ID are required'
      }, { status: 400 });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid email format'
      }, { status: 400 });
    }

    // Check if Mailtrap is configured
    if (!process.env.MAILTRAP_TOKEN) {
      return NextResponse.json({
        success: false,
        error: 'Email service not configured'
      }, { status: 500 });
    }

    // Generate OTP
    const otp = generateOTP();
    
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
        otp_code: otp,
        session_id: sessionId,
        ip_address: ipAddress,
        user_agent: userAgent,
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString() // 10 minutes
      });

    if (dbError) {
      console.error('Database error:', dbError);
      return NextResponse.json({
        success: false,
        error: 'Failed to store OTP'
      }, { status: 500 });
    }

    // Send email using Mailtrap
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
            Account Verification Required
          </h1>
          
          <p style="color: #374151; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
            Hello,
          </p>
          
          <p style="color: #374151; font-size: 16px; line-height: 1.6; margin-bottom: 24px;">
            Please use the verification code below to complete your account verification process:
          </p>
          
          <!-- OTP Code Display -->
          <div style="background-color: #f8fafc; padding: 24px; border-radius: 8px; margin-bottom: 32px; text-align: center; border: 2px solid #e2e8f0;">
            <p style="color: #475569; font-size: 14px; margin-bottom: 12px;">Verification Code</p>
            <div style="color: #1e293b; font-size: 24px; font-weight: 600; margin: 0; letter-spacing: 4px; font-family: monospace;">
              ${otp}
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

    try {
      await client.send({
        from: { name: 'AutoVerify', email: SENDER_EMAIL },
        to: [{ email }],
        subject: 'Complete your account verification',
        html: emailHtml,
        category: 'transactional',
        text: `Hello,\n\nPlease use this verification code to complete your account verification: ${otp}\n\nThis code is valid for 10 minutes.\n\nIf you did not request this verification, please disregard this message.\n\nBest regards,\nAutoVerify Team\n\nAutoVerify\n123 Business Street\nSuite 100, Tech City, TC 12345\nUnited States`
      });

      return NextResponse.json({
        success: true,
        message: 'OTP sent successfully'
      });

    } catch (emailError) {
      console.error('Email sending error:', emailError);
      
      // Clean up the OTP from database if email sending failed
      await supabaseAdmin
        .from('email_otp')
        .delete()
        .eq('email', email)
        .eq('session_id', sessionId)
        .eq('otp_code', otp);

      return NextResponse.json({
        success: false,
        error: 'Failed to send email'
      }, { status: 500 });
    }

  } catch (error) {
    console.error('OTP generation error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
}

 