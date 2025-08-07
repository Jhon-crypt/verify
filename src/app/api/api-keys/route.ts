import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import crypto from 'crypto'
import Logger from '@/lib/logger'
import { getUserFromRequest, createUnauthorizedResponse } from '@/lib/auth-utils'

// Generate a cryptographically secure API key
function generateApiKey(prefix: string = 'ak'): string {
  const randomBytes = crypto.randomBytes(32)
  return `${prefix}_${randomBytes.toString('hex')}`
}

// Hash API key for storage using Web Crypto API
async function hashApiKey(apiKey: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(apiKey);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// GET - Fetch all API keys for an organization
export async function GET(request: NextRequest) {
  const startTime = Date.now();
  let statusCode = 200;
  let error: string | undefined;
  let organizationId: string | undefined;

  try {
    // Get authenticated user
    const user = getUserFromRequest(request);
    
    if (!user) {
      return createUnauthorizedResponse('Authentication required to access API keys');
    }

    organizationId = user.organizationId;

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const status = searchParams.get('status') || ''
    const page = parseInt(searchParams.get('page') || '0')
    const limit = parseInt(searchParams.get('limit') || '10')
    const offset = page * limit

    // Note: Removed API-level read logging to avoid duplicates with frontend page view logging

    let query = supabaseAdmin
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
      .eq('organization_id', organizationId)
      .order('created_at', { ascending: false })

    // Apply search filter
    if (search) {
      query = query.ilike('name', `%${search}%`)
    }

    // Apply status filter
    if (status && status !== 'all') {
      query = query.eq('status', status)
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1)

    const { data: apiKeys, error: fetchError } = await query

    if (fetchError) {
      throw new Error(`Failed to fetch API keys: ${fetchError.message}`);
    }

    // Get total count for pagination
    let countQuery = supabaseAdmin
      .from('api_keys')
      .select('id', { count: 'exact', head: true })
      .eq('organization_id', organizationId)

    if (search) {
      countQuery = countQuery.ilike('name', `%${search}%`)
    }

    if (status && status !== 'all') {
      countQuery = countQuery.eq('status', status)
    }

    const { count, error: countError } = await countQuery

    if (countError) {
      console.error('Error counting API keys:', countError)
      await Logger.logError({
        organizationId,
        errorType: 'database_error',
        errorMessage: `Failed to count API keys: ${countError.message}`,
        component: 'api_keys',
        operation: 'count_api_keys',
        ...Logger.getRequestInfo(request)
      });
    }

    // Transform the data to match frontend expectations
    const transformedApiKeys = apiKeys?.map(key => ({
      id: key.id,
      name: key.name,
      key: key.key_prefix + '•••••••••••••••••••••••••••••••', // Show only prefix
      keyPrefix: key.key_prefix,
      permissions: key.permissions || {},
      allowedEndpoints: key.allowed_endpoints,
      rateLimitPerMinute: key.rate_limit_per_minute,
      rateLimitPerHour: key.rate_limit_per_hour,
      rateLimitPerDay: key.rate_limit_per_day,
      allowedIps: key.allowed_ips,
      status: key.status,
      expiresAt: key.expires_at,
      lastUsed: key.last_used_at || null,
      lastUsedIp: key.last_used_ip,
      totalRequests: key.total_requests || 0,
      createdAt: key.created_at,
      updatedAt: key.updated_at
    })) || []

    const durationMs = Date.now() - startTime;

    // Log successful API completion
    await Logger.logApiAccess(
      request,
      '/api/api-keys',
      'GET',
      statusCode,
      durationMs,
      organizationId
    );

    return NextResponse.json({
      apiKeys: transformedApiKeys,
      totalCount: count || 0,
      page,
      limit,
      totalPages: Math.ceil((count || 0) / limit)
    })
  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;

    console.error('API Keys API error:', err);

    await Logger.logApiAccess(
      request,
      '/api/api-keys',
      'GET',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// POST - Create a new API key
export async function POST(request: NextRequest) {
  const startTime = Date.now();
  let statusCode = 201;
  let error: string | undefined;
  let organizationId: string | undefined;
  let apiKeyId: string | undefined;

  try {
    // Get authenticated user
    const user = getUserFromRequest(request);
    
    if (!user) {
      return createUnauthorizedResponse('Authentication required to create API keys');
    }

    organizationId = user.organizationId;

    const body = await request.json()
    const {
      name,
      permissions,
      allowed_endpoints,
      rate_limit_per_minute,
      rate_limit_per_hour,
      rate_limit_per_day,
      allowed_ips,
      expires_at
    } = body

    // Log API key creation attempt
    await Logger.logActivity({
      organizationId,
      actorType: 'user',
      action: 'create',
      resourceType: 'api_key',
      eventType: 'api_key_creation_started',
      eventCategory: 'api_management',
      severity: 'info',
      title: 'API Key Creation Started',
      description: `Starting API key creation: ${name}`,
      context: {
        name,
        permissions,
        allowed_endpoints,
        rate_limits: {
          per_minute: rate_limit_per_minute,
          per_hour: rate_limit_per_hour,
          per_day: rate_limit_per_day
        },
        allowed_ips,
        expires_at
      },
      ...Logger.getRequestInfo(request),
      status: 'started'
    });

    // Validate required fields
    if (!name) {
      statusCode = 400;
      error = 'Name is required';

      await Logger.logError({
        organizationId,
        errorType: 'validation_error',
        errorMessage: error,
        component: 'api_keys',
        operation: 'create_api_key',
        inputData: { name, hasPermissions: !!permissions },
        ...Logger.getRequestInfo(request)
      });

      return NextResponse.json({ 
        error 
      }, { status: statusCode })
    }

    // Generate the API key
    const apiKey = generateApiKey('ak')
    const keyHash = await hashApiKey(apiKey)
    const keyPrefix = apiKey.substring(0, 12) // First 12 characters for display

    // Create the API key record
    const { data: newApiKey, error: createError } = await supabaseAdmin
      .from('api_keys')
      .insert({
        organization_id: organizationId,
        name,
        key_hash: keyHash,
        key_prefix: keyPrefix,
        permissions: JSON.stringify(permissions || {}),
        allowed_endpoints: allowed_endpoints || null,
        rate_limit_per_minute: rate_limit_per_minute || 100,
        rate_limit_per_hour: rate_limit_per_hour || 1000,
        rate_limit_per_day: rate_limit_per_day || 10000,
        allowed_ips: allowed_ips || null,
        expires_at: expires_at || null,
        status: 'active',
        created_by_user_id: user.userId || '00000000-0000-0000-0000-000000000001'
      })
      .select()
      .single()

    if (createError) {
      throw new Error(`Failed to create API key: ${createError.message}`);
    }

    apiKeyId = newApiKey.id;

    // Log successful API key creation
    await Logger.logActivity({
      organizationId,
      userId: user.userId,
      actorType: 'user',
      action: 'create',
      resourceType: 'api_key',
      resourceId: apiKeyId,
      resourceName: name,
      eventType: 'api_key_created',
      eventCategory: 'api_management',
      severity: 'info',
      title: 'API Key Created Successfully',
      description: `API key "${name}" created successfully`,
      context: {
        apiKeyId,
        keyPrefix,
        permissions: newApiKey.permissions,
        rateLimits: {
          per_minute: newApiKey.rate_limit_per_minute,
          per_hour: newApiKey.rate_limit_per_hour,
          per_day: newApiKey.rate_limit_per_day
        }
      },
      ...Logger.getRequestInfo(request),
      status: 'completed'
    });

    await Logger.logSecurity({
      organizationId,
      eventType: 'api_key_created',
      eventSubtype: 'credential_generation',
      severity: 'medium',
      userId: user.userId,
      description: 'New API key generated',
      details: {
        apiKeyName: name,
        keyPrefix,
        permissions: permissions || {},
        allowedEndpoints: allowed_endpoints,
        rateLimits: {
          per_minute: rate_limit_per_minute || 100,
          per_hour: rate_limit_per_hour || 1000,
          per_day: rate_limit_per_day || 10000
        }
      },
      riskScore: 5,
      riskFactors: 'New authentication credential created',
      ...Logger.getRequestInfo(request)
    });

    const durationMs = Date.now() - startTime;

    // Log API access and performance
    await Logger.logApiAccess(
      request,
      '/api/api-keys',
      'POST',
      statusCode,
      durationMs,
      organizationId,
      user.userId
    );

    // Return the new API key with the actual key value (only shown once)
    return NextResponse.json({
      success: true,
      apiKey: {
        id: newApiKey.id,
        name: newApiKey.name,
        key: apiKey, // Full key returned only on creation
        keyPrefix: newApiKey.key_prefix,
        permissions: newApiKey.permissions,
        allowedEndpoints: newApiKey.allowed_endpoints,
        rateLimitPerMinute: newApiKey.rate_limit_per_minute,
        rateLimitPerHour: newApiKey.rate_limit_per_hour,
        rateLimitPerDay: newApiKey.rate_limit_per_day,
        allowedIps: newApiKey.allowed_ips,
        status: newApiKey.status,
        expiresAt: newApiKey.expires_at,
        lastUsed: newApiKey.last_used_at,
        lastUsedIp: newApiKey.last_used_ip,
        totalRequests: newApiKey.total_requests || 0,
        createdAt: newApiKey.created_at,
        updatedAt: newApiKey.updated_at
      }
    }, { status: 201 })

  } catch (err) {
    error = err instanceof Error ? err.message : 'Unknown error';
    statusCode = 500;
    const durationMs = Date.now() - startTime;

    console.error('Create API key error:', err);

    await Logger.logError({
      organizationId,
      errorType: 'api_key_creation_error',
      errorMessage: error,
      component: 'api_keys',
      operation: 'create_api_key',
      exceptionClass: err instanceof Error ? err.constructor.name : 'Unknown',
      stackTrace: err instanceof Error ? err.stack : undefined,
      ...Logger.getRequestInfo(request)
    });

    await Logger.logApiAccess(
      request,
      '/api/api-keys',
      'POST',
      statusCode,
      durationMs,
      organizationId,
      undefined,
      error
    );

    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
} 