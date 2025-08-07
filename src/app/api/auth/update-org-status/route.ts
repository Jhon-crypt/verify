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

    // First get the user to find their organization
    const { data: user, error: userError } = await supabaseAdmin
      .from('users')
      .select('organization_id')
      .eq('email', email.toLowerCase())
      .single()

    if (userError || !user) {
      return NextResponse.json({
        success: false,
        error: 'User not found'
      }, { status: 404 })
    }

    // Update organization status to active
    const { data: org, error: orgError } = await supabaseAdmin
      .from('organizations')
      .update({
        status: 'active'
      })
      .eq('id', user.organization_id)
      .select('id, business_name, status')

    if (orgError) {
      console.error('Error updating organization status:', orgError)
      return NextResponse.json({
        success: false,
        error: 'Failed to update organization status'
      }, { status: 500 })
    }

    if (!org || org.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'Organization not found'
      }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      message: 'Organization status updated successfully',
      data: org[0]
    })

  } catch (error) {
    console.error('Update organization status error:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
} 