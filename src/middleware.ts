import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface JWTPayload {
  userId: string;
  organizationId: string;
  email: string;
  role: string;
  iat?: number;
  exp?: number;
}

// Hash API key using Web Crypto API (same as in creation)
async function hashApiKey(apiKey: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(apiKey);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

// Base64 URL decode helper
function base64UrlDecode(str: string): string {
  // Replace URL-safe characters and add padding if needed
  str = str.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) {
    str += '=';
  }
  return atob(str);
}

// Verify JWT token using Web Crypto API
async function verifyJWTToken(token: string): Promise<{ userId: string; organizationId: string } | null> {
  try {
    const jwtSecret = process.env.JWT_SECRET || 'fallback-secret-key';
    
    // Split the JWT token
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    const [headerB64, payloadB64, signatureB64] = parts;
    
    // Decode and parse the payload
    const payloadJson = base64UrlDecode(payloadB64);
    const payload = JSON.parse(payloadJson) as JWTPayload;
    
    // Check expiration
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    // Create the message to verify (header + '.' + payload)
    const message = `${headerB64}.${payloadB64}`;
    const encoder = new TextEncoder();
    const messageData = encoder.encode(message);

    // Import the secret key
    const keyData = encoder.encode(jwtSecret);
    const cryptoKey = await crypto.subtle.importKey(
      'raw',
      keyData,
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    // Decode the signature
    const signatureBytes = Uint8Array.from(atob(signatureB64.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

    // Verify the signature
    const isValid = await crypto.subtle.verify(
      'HMAC',
      cryptoKey,
      signatureBytes,
      messageData
    );

    if (!isValid) {
      return null;
    }

    return {
      userId: payload.userId,
      organizationId: payload.organizationId
    };
  } catch (error) {
    console.error('JWT verification failed:', error);
    return null;
  }
}

export async function middleware(request: NextRequest) {
  // Handle API v1 routes with API key authentication
  if (request.nextUrl.pathname.startsWith('/api/v1/')) {
    // Skip API key check for verification-related endpoints
    if (request.nextUrl.pathname.includes('/verification/sessions/') ||
        request.nextUrl.pathname.includes('/documents/') ||
        request.nextUrl.pathname.includes('/analyze/') ||
        request.nextUrl.pathname.includes('/government-data')) {
      return NextResponse.next();
    }
    return await handleApiKeyAuth(request);
  }

  // Public verification endpoints should NOT require authentication
  if (request.nextUrl.pathname.startsWith('/api/verify/') ||
      request.nextUrl.pathname.startsWith('/api/documents/') ||
      (request.nextUrl.pathname.startsWith('/api/customers') && request.method === 'POST') ||
      (request.nextUrl.pathname.includes('/verification') && request.method === 'PATCH')) {
    return NextResponse.next();
  }

  // Handle dashboard API routes with JWT authentication
  if (request.nextUrl.pathname.startsWith('/api/dashboard/') || 
      request.nextUrl.pathname.startsWith('/api/customers') ||
      request.nextUrl.pathname.startsWith('/api/sessions')) {
    return await handleJWTAuth(request);
  }

  return NextResponse.next();
}

async function handleJWTAuth(request: NextRequest) {
  const authHeader = request.headers.get('authorization');
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return NextResponse.json(
      { 
        error: 'Authentication required',
        message: 'Please provide a valid JWT token in the Authorization header'
      },
      { status: 401 }
    );
  }

  const token = authHeader.substring(7);
  const verificationResult = await verifyJWTToken(token);

  if (!verificationResult) {
    return NextResponse.json(
      { 
        error: 'Invalid token',
        message: 'The provided JWT token is invalid or expired'
      },
      { status: 401 }
    );
  }

  // Add user context to request headers for use in API endpoints
  const response = NextResponse.next();
  response.headers.set('x-user-id', verificationResult.userId);
  response.headers.set('x-organization-id', verificationResult.organizationId);

  return response;
}

async function handleApiKeyAuth(request: NextRequest) {
  const apiKey = request.headers.get('x-api-key') || request.headers.get('Authorization')?.replace('Bearer ', '');
  
  if (!apiKey) {
    return NextResponse.json(
      { 
        error: 'API key required',
        message: 'Please provide your API key in the x-api-key header or Authorization header'
      },
      { status: 401 }
    );
  }

  console.log('🔑 API Key received:', apiKey.substring(0, 12) + '...');

  try {
    // Hash the provided API key to compare with stored hashes
    const providedKeyHash = await hashApiKey(apiKey);
    console.log('🔐 Generated hash for comparison');

    // First, let's check if any API keys exist at all
    const { data: allKeys } = await supabase
      .from('api_keys')
      .select('id, name, key_prefix, status');
    
    console.log('📊 Total API keys in database:', allKeys?.length || 0);
    console.log('🔍 All API key prefixes:', allKeys?.map(k => ({ prefix: k.key_prefix, status: k.status })));

    // Get all active API keys to verify against (without organizations join)
    const { data: apiKeys, error } = await supabase
      .from('api_keys')
      .select(`
        id,
        organization_id,
        name,
        key_hash,
        key_prefix,
        permissions,
        allowed_endpoints,
        rate_limit_per_minute,
        rate_limit_per_hour,
        rate_limit_per_day,
        status,
        expires_at,
        total_requests
      `)
      .eq('status', 'active');

    console.log('🔓 Active API keys found:', apiKeys?.length || 0);
    console.log('❌ Database error:', error);

    if (error) {
      console.error('Database query error:', error);
      return NextResponse.json(
        { 
          error: 'Database error',
          message: 'Error querying API keys: ' + error.message
        },
        { status: 500 }
      );
    }

    if (!apiKeys || apiKeys.length === 0) {
      console.log('⚠️ No active API keys found in database');
      return NextResponse.json(
        { 
          error: 'Invalid API key',
          message: 'The provided API key is invalid or has been revoked'
        },
        { status: 401 }
      );
    }

    // Find the matching API key by comparing hashes
    let keyData = null;
    const hashComparisonResults = [];
    
    for (const key of apiKeys) {
      console.log(`🔍 Comparing with key: ${key.name} (${key.key_prefix}...)`);
      const isMatch = providedKeyHash === key.key_hash;
      hashComparisonResults.push({ name: key.name, prefix: key.key_prefix, match: isMatch });
      
      if (isMatch) {
        keyData = key;
        console.log('✅ Found matching API key:', key.name);
        break;
      }
    }

    console.log('🔄 Hash comparison results:', hashComparisonResults);

    if (!keyData) {
      console.log('❌ No matching API key found');
      return NextResponse.json(
        { 
          error: 'Invalid API key',
          message: 'The provided API key is invalid or has been revoked'
        },
        { status: 401 }
      );
    }

    // Check if key is expired
    if (keyData.expires_at && new Date(keyData.expires_at) < new Date()) {
      return NextResponse.json(
        { 
          error: 'API key expired',
          message: 'Your API key has expired. Please generate a new one'
        },
        { status: 401 }
      );
    }

    // Check organization status separately (optional - can be removed if organizations table doesn't exist)
    try {
      const { data: organization } = await supabase
        .from('organizations')
        .select('id, business_name, status')
        .eq('id', keyData.organization_id)
        .single();
      
      if (organization && organization.status !== 'active') {
        return NextResponse.json(
          { 
            error: 'Organization inactive',
            message: 'Your organization account is not active'
          },
          { status: 403 }
        );
      }
    } catch (orgError) {
      // Organization check failed - log but continue (maybe organizations table doesn't exist yet)
      console.log('⚠️ Organization check skipped:', orgError);
    }

    // Check rate limits
    const rateLimitCheck = await checkRateLimit();
    if (!rateLimitCheck.allowed) {
      return NextResponse.json(
        { 
          error: 'Rate limit exceeded',
          message: `Rate limit exceeded. Limit: ${rateLimitCheck.limit} requests per ${rateLimitCheck.window}`,
          retryAfter: rateLimitCheck.retryAfter
        },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Limit': rateLimitCheck.limit.toString(),
            'X-RateLimit-Remaining': rateLimitCheck.remaining.toString(),
            'X-RateLimit-Reset': rateLimitCheck.resetTime.toString()
          }
        }
      );
    }

    // Log API usage
    await logApiUsage(keyData.id, keyData.organization_id, request, keyData.total_requests || 0);

    // Add organization info to request headers for use in API endpoints
    const response = NextResponse.next();
    response.headers.set('x-organization-id', keyData.organization_id);
    response.headers.set('x-api-key-id', keyData.id);
    response.headers.set('x-api-key-name', keyData.name);

    return response;
  } catch (error) {
    console.error('API key verification error:', error);
    return NextResponse.json(
      { 
        error: 'Authentication error',
        message: 'An error occurred while verifying your API key'
      },
      { status: 500 }
    );
  }
}

async function checkRateLimit() {
  // Simple rate limiting implementation
  // In production, you'd use Redis or similar for this
  const now = Date.now();
  const oneMinute = 60 * 1000;

  // For demo purposes, we'll allow unlimited requests
  return {
    allowed: true,
    limit: 1000,
    remaining: 999,
    resetTime: now + oneMinute,
    window: 'minute',
    retryAfter: 0
  };
}

async function logApiUsage(apiKeyId: string, organizationId: string, request: NextRequest, currentCount: number) {
  try {
    // Update the request count
    await supabase
      .from('api_keys')
      .update({
        total_requests: currentCount + 1,
        last_used_at: new Date().toISOString()
      })
      .eq('id', apiKeyId);

    // Log the API usage (optional)
    await supabase.from('api_usage').insert({
      api_key_id: apiKeyId,
      organization_id: organizationId,
      endpoint: request.nextUrl.pathname,
      method: request.method,
      ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '127.0.0.1',
      user_agent: request.headers.get('user-agent') || '',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    console.error('Error logging API usage:', error);
    // Don't fail the request if logging fails
  }
}

export const config = {
  matcher: [
    // V1 API has its own authentication middleware, exclude from main middleware
    // '/api/v1/:path*',
    '/api/dashboard/:path*',
    '/api/customers/:path*',
    '/api/sessions/:path*'
  ]
} 