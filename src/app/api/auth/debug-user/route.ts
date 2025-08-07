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

    // Get user details (without password hash for security)
    const { data: user, error } = await supabaseAdmin
      .from('users')
      .select(`
        id,
        email,
        full_name,
        status,
        email_verified_at,
        organization_id,
        role,
        created_at,
        organizations!inner(
          id,
          business_name,
          status
        )
      `)
      .eq('email', email.toLowerCase())
      .single()

    if (error || !user) {
      return NextResponse.json({
        success: false,
        error: 'User not found',
        details: error?.message
      }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      user: user
    })

  } catch (error) {
    console.error('Debug user error:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
} 