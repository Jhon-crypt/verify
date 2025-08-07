import { NextRequest, NextResponse } from 'next/server'
import { fixOrganizationIds } from '@/scripts/fix-organization-ids'

export async function POST(request: NextRequest) {
  try {
    // Add a simple auth check (in production, you'd want proper admin auth)
    const { searchParams } = new URL(request.url)
    const adminKey = searchParams.get('key')
    
    if (adminKey !== 'fix-org-ids-2024') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    console.log('Starting organization ID fix via API...')
    await fixOrganizationIds()
    
    return NextResponse.json({ 
      success: true, 
      message: 'Organization IDs fixed successfully' 
    })
  } catch (error) {
    console.error('Fix org IDs API error:', error)
    return NextResponse.json({ 
      error: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 })
  }
} 