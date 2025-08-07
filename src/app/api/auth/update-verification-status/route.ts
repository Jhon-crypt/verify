import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const { userId, email } = await request.json()

    if (!userId || !email) {
      return NextResponse.json({
        success: false,
        error: 'Missing userId or email'
      }, { status: 400 })
    }

    // Update user status in custom users table
    const { error: userUpdateError } = await supabaseAdmin
      .from('users')
      .update({
        status: 'active',
        email_verified_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', userId)

    if (userUpdateError) {
      console.error('Error updating user status:', userUpdateError)
      return NextResponse.json({
        success: false,
        error: 'Failed to update user status'
      }, { status: 500 })
    }

    // Update business signup process to mark email verification as completed
    const { error: signupUpdateError } = await supabaseAdmin
      .from('business_signup_process')
      .update({
        email_verification_completed: true,
        updated_at: new Date().toISOString()
      })
      .eq('merchant_user_id', userId)

    if (signupUpdateError) {
      console.error('Error updating signup process:', signupUpdateError)
      // Don't fail the request for this error since user status was updated successfully
    }

    return NextResponse.json({
      success: true,
      message: 'Verification status updated successfully'
    })

  } catch (error) {
    console.error('Update verification status error:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
} 