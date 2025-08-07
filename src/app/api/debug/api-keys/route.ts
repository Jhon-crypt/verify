import { NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function GET() {
  try {
    const { data: apiKeys, error } = await supabaseAdmin
      .from('api_keys')
      .select('id, name, key_prefix, key_hash, status, created_at, organization_id')
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) {
      return NextResponse.json({ 
        error: 'Database error', 
        details: error 
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      count: apiKeys?.length || 0,
      apiKeys: apiKeys?.map(key => ({
        id: key.id,
        name: key.name,
        prefix: key.key_prefix,
        status: key.status,
        created_at: key.created_at,
        organization_id: key.organization_id,
        hashLength: key.key_hash?.length || 0
      })) || []
    });
  } catch (error) {
    console.error('Debug API error:', error);
    return NextResponse.json({ 
      error: 'Server error', 
      details: error instanceof Error ? error.message : 'Unknown error' 
    }, { status: 500 });
  }
} 