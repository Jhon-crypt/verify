import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(request: NextRequest) {
  try {
    const { organizationId } = await request.json()

    if (!organizationId) {
      return NextResponse.json({
        success: false,
        error: 'Missing organizationId'
      }, { status: 400 })
    }

    // Delete the organization record
    const { error: deleteError } = await supabaseAdmin
      .from('organizations')
      .delete()
      .eq('id', organizationId)

    if (deleteError) {
      console.error('Organization cleanup error:', deleteError)
      return NextResponse.json({
        success: false,
        error: 'Failed to cleanup organization'
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Organization cleaned up successfully'
    })

  } catch (error) {
    console.error('Cleanup signup error:', error)
    return NextResponse.json({
      success: false,
      error: 'Internal server error'
    }, { status: 500 })
  }
} 