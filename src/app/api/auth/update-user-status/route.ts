import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json({
        success: false,
        error: 'Email is required'
      }, { status: 400 })
    }

    // Update user status to active
    const { data, error } = await supabaseAdmin
      .from('users')
      .update({
        status: 'active',
        email_verified_at: new Date().toISOString()
      })
      .eq('email', email.toLowerCase())
      .select('id, email, status, email_verified_at')

    if (error) {
      console.error('Error updating user status:', error)
      return NextResponse.json({
        success: false,
        error: 'Failed to update user status'
      }, { status: 500 })
    }

    if (!data || data.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'User not found'
      }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      message: 'User status updated successfully',
      data: data[0]
    })

  } catch (error) {
    console.error('Update user status error:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
} 