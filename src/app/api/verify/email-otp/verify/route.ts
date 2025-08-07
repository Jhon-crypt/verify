import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';

// POST /api/verify/email-otp/verify - Verify OTP code
export async function POST(request: NextRequest) {
  try {
    const { email, otp, sessionId } = await request.json();

    if (!email || !otp || !sessionId) {
      return NextResponse.json({
        success: false,
        error: 'Email, OTP, and session ID are required'
      }, { status: 400 });
    }

    // Validate OTP format (6 digits)
    if (!/^\d{6}$/.test(otp)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid OTP format'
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
          attempts: supabaseAdmin.rpc('increment_attempts'),
          status: supabaseAdmin.rpc('check_max_attempts')
        })
        .eq('email', email)
        .eq('session_id', sessionId)
        .eq('status', 'pending');

      return NextResponse.json({
        success: false,
        error: 'Invalid or expired OTP'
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
        error: 'OTP has expired'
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
        error: 'Maximum verification attempts exceeded'
      }, { status: 400 });
    }

    // Verify OTP
    if (otpRecord.otp_code === otp) {
      // Mark as verified
      await supabaseAdmin
        .from('email_otp')
        .update({ 
          status: 'verified',
          verified_at: new Date().toISOString()
        })
        .eq('id', otpRecord.id);

      return NextResponse.json({
        success: true,
        message: 'Email verified successfully'
      });
    } else {
      // Increment attempts
      await supabaseAdmin
        .from('email_otp')
        .update({ 
          attempts: otpRecord.attempts + 1,
          status: (otpRecord.attempts + 1) >= otpRecord.max_attempts ? 'failed' : 'pending'
        })
        .eq('id', otpRecord.id);

      return NextResponse.json({
        success: false,
        error: 'Invalid OTP'
      }, { status: 400 });
    }

  } catch (error) {
    console.error('OTP verification error:', error);
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 });
  }
} 