import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'

interface ApiKeyUpdateData {
  name?: string
  permissions?: string
  allowed_endpoints?: string | null
  rate_limit_per_minute?: number
  rate_limit_per_hour?: number
  rate_limit_per_day?: number
  allowed_ips?: string | null
  expires_at?: string | null
  status?: string
  updated_at: string
}

// GET - Fetch a specific API key
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const { data: apiKey, error } = await supabaseAdmin
      .from('api_keys')
      .select(`
        id,
        name,
        key_prefix,
        permissions,
        allowed_endpoints,
        rate_limit_per_minute,
        rate_limit_per_hour,
        rate_limit_per_day,
        allowed_ips,
        status,
        expires_at,
        last_used_at,
        last_used_ip,
        total_requests,
        created_at,
        updated_at
      `)
      .eq('id', id)
      .single()

    if (error || !apiKey) {
      return NextResponse.json({ error: 'API key not found' }, { status: 404 })
    }

    // Transform the data to match frontend expectations
    const transformedApiKey = {
      id: apiKey.id,
      name: apiKey.name,
      key: apiKey.key_prefix + '•••••••••••••••••••••••••••••••', // Show only prefix
      keyPrefix: apiKey.key_prefix,
      permissions: apiKey.permissions || {},
      allowedEndpoints: apiKey.allowed_endpoints,
      rateLimitPerMinute: apiKey.rate_limit_per_minute,
      rateLimitPerHour: apiKey.rate_limit_per_hour,
      rateLimitPerDay: apiKey.rate_limit_per_day,
      allowedIps: apiKey.allowed_ips,
      status: apiKey.status,
      expiresAt: apiKey.expires_at,
      lastUsed: apiKey.last_used_at || null,
      lastUsedIp: apiKey.last_used_ip,
      totalRequests: apiKey.total_requests || 0,
      createdAt: apiKey.created_at,
      updatedAt: apiKey.updated_at
    }

    return NextResponse.json({ apiKey: transformedApiKey })
  } catch (error) {
    console.error('Error fetching API key:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// PUT - Update an API key
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const {
      name,
      permissions,
      allowed_endpoints,
      rate_limit_per_minute,
      rate_limit_per_hour,
      rate_limit_per_day,
      allowed_ips,
      expires_at,
      status
    } = body

    // Build update object with only provided fields
    const updateData: ApiKeyUpdateData = {
      updated_at: new Date().toISOString()
    }
    
    if (name !== undefined) updateData.name = name
    if (permissions !== undefined) updateData.permissions = JSON.stringify(permissions)
    if (allowed_endpoints !== undefined) updateData.allowed_endpoints = allowed_endpoints
    if (rate_limit_per_minute !== undefined) updateData.rate_limit_per_minute = rate_limit_per_minute
    if (rate_limit_per_hour !== undefined) updateData.rate_limit_per_hour = rate_limit_per_hour
    if (rate_limit_per_day !== undefined) updateData.rate_limit_per_day = rate_limit_per_day
    if (allowed_ips !== undefined) updateData.allowed_ips = allowed_ips
    if (expires_at !== undefined) updateData.expires_at = expires_at
    if (status !== undefined) updateData.status = status

    const { data: updatedApiKey, error } = await supabaseAdmin
      .from('api_keys')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error updating API key:', error)
      return NextResponse.json({ error: 'Failed to update API key' }, { status: 500 })
    }

    if (!updatedApiKey) {
      return NextResponse.json({ error: 'API key not found' }, { status: 404 })
    }

    // Transform the data to match frontend expectations
    const transformedApiKey = {
      id: updatedApiKey.id,
      name: updatedApiKey.name,
      key: updatedApiKey.key_prefix + '•••••••••••••••••••••••••••••••',
      keyPrefix: updatedApiKey.key_prefix,
      permissions: updatedApiKey.permissions || {},
      allowedEndpoints: updatedApiKey.allowed_endpoints,
      rateLimitPerMinute: updatedApiKey.rate_limit_per_minute,
      rateLimitPerHour: updatedApiKey.rate_limit_per_hour,
      rateLimitPerDay: updatedApiKey.rate_limit_per_day,
      allowedIps: updatedApiKey.allowed_ips,
      status: updatedApiKey.status,
      expiresAt: updatedApiKey.expires_at,
      lastUsed: updatedApiKey.last_used_at || null,
      lastUsedIp: updatedApiKey.last_used_ip,
      totalRequests: updatedApiKey.total_requests || 0,
      createdAt: updatedApiKey.created_at,
      updatedAt: updatedApiKey.updated_at
    }

    return NextResponse.json({ 
      success: true,
      apiKey: transformedApiKey 
    })
  } catch (error) {
    console.error('Error updating API key:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE - Revoke/delete an API key
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    // Instead of hard deleting, we'll revoke the key (set status to 'revoked')
    const { data: revokedKey, error } = await supabaseAdmin
      .from('api_keys')
      .update({
        status: 'revoked',
        revoked_at: new Date().toISOString(),
        revoked_by_user_id: '00000000-0000-0000-0000-000000000000', // In production, get from session
        revocation_reason: 'Deleted by user',
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Error revoking API key:', error)
      return NextResponse.json({ error: 'Failed to revoke API key' }, { status: 500 })
    }

    if (!revokedKey) {
      return NextResponse.json({ error: 'API key not found' }, { status: 404 })
    }

    return NextResponse.json({ 
      success: true,
      message: 'API key revoked successfully' 
    })
  } catch (error) {
    console.error('Error revoking API key:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
} 