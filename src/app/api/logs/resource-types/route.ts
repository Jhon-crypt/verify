import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { getUserFromRequest } from '@/lib/auth-utils';

export async function GET(request: NextRequest) {
  try {
    // Get user and organization from authentication
    const user = await getUserFromRequest(request);
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }

    // Fetch distinct resource types for this organization
    const { data, error } = await supabaseAdmin
      .from('activity_logs')
      .select('resource_type')
      .eq('organization_id', user.organizationId)
      .not('resource_type', 'is', null);

    if (error) {
      console.error('Error fetching resource types:', error);
      return NextResponse.json(
        { success: false, error: 'Failed to fetch resource types' },
        { status: 500 }
      );
    }

    // Get unique resource types
    const resourceTypes = [...new Set(data.map(item => item.resource_type))].filter(Boolean);

    return NextResponse.json({
      success: true,
      resourceTypes: resourceTypes.sort()
    });

  } catch (error) {
    console.error('Resource types API error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
} 