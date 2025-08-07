import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getUserFromRequest, createUnauthorizedResponse } from '@/lib/auth-utils'

// Map session status to component status
function mapSessionStatusToComponentStatus(status: string): 'verified' | 'pending' | 'failed' {
  switch (status) {
    case 'completed':
    case 'passed':
      return 'verified'
    case 'in_progress':
    case 'pending':
    case 'initiated':
      return 'pending'
    case 'failed':
    case 'rejected':
    case 'expired':
    case 'cancelled':
      return 'failed'
    default:
      return 'pending'
  }
}

export async function GET(request: NextRequest) {
  try {
    // Extract user and organization from authentication
    const user = await getUserFromRequest(request)
    if (!user) {
      return createUnauthorizedResponse('Authentication required to access recent verifications')
    }

    const organizationId = user.organizationId

    // Get customers with their most recent verification session
    const { data: customers, error: customersError } = await supabaseAdmin
      .from('customers')
      .select(`
        id,
        full_name,
        email,
        gender,
        avatar_url,
        status,
        verification_level,
        created_at,
        verification_sessions (
          id,
          status,
          verification_method,
          created_at,
          completed_at
        )
      `)
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })
      .limit(10)

    if (customersError) {
      console.error('Error fetching customers:', customersError)
      return NextResponse.json({ error: 'Failed to fetch verification data' }, { status: 500 })
    }

    // Transform the data to match the frontend component format
    const recentVerifications = customers?.map(customer => {
      // Get the most recent verification session
      const latestSession = customer.verification_sessions?.[0]
      
      return {
        id: customer.id,
        name: customer.full_name || 'Unknown',
        email: customer.email || '',
        avatar: customer.avatar_url || '/avatars/default.jpg',
        status: customer.status || 'pending',
        date: customer.created_at,
        gender: customer.gender || 'unknown',
        verificationType: latestSession?.verification_method || 'identity',
        completedAt: latestSession?.completed_at
      }
    }) || []

    // Group by status for easier filtering
    const groupedVerifications = {
      all: recentVerifications,
      verified: recentVerifications.filter(v => v.status === 'verified'),
      pending: recentVerifications.filter(v => v.status === 'pending'),
      failed: recentVerifications.filter(v => v.status === 'failed')
    }

    return NextResponse.json({ verifications: groupedVerifications })
  } catch (error) {
    console.error('Error in recent verifications API:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
} 