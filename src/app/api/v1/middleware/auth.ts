import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createHash } from 'crypto';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

interface AuthResult {
  isValid: boolean;
  organizationId?: string;
  apiKeyId?: string;
  error?: string;
}

export async function validateApiKey(request: NextRequest): Promise<AuthResult> {
  try {
    // Get API key from either x-api-key header or Authorization header
    let apiKey = request.headers.get('x-api-key');
    
    if (!apiKey) {
      // Try Authorization header with Bearer format
      const authHeader = request.headers.get('authorization');
      if (authHeader && authHeader.startsWith('Bearer ')) {
        apiKey = authHeader.replace(/^Bearer\s+/, '');
      }
    }

    if (!apiKey) {
      return { isValid: false, error: 'Missing API key. Provide x-api-key header or Authorization: Bearer header' };
    }

    // Hash the API key to match against database
    const keyHash = createHash('sha256').update(apiKey).digest('hex');

    // Query database for API key
    const { data: apiKeyData, error: queryError } = await supabase
      .from('api_keys')
      .select('id, organization_id, status, expires_at, last_used_at, total_requests')
      .eq('key_hash', keyHash)
      .single();

    if (queryError || !apiKeyData) {
      return { isValid: false, error: 'Invalid API key' };
    }

    // Check if API key is active
    if (apiKeyData.status !== 'active') {
      return { isValid: false, error: 'API key is inactive' };
    }

    // Check if API key has expired
    if (apiKeyData.expires_at && new Date(apiKeyData.expires_at) < new Date()) {
      return { isValid: false, error: 'API key has expired' };
    }

    // Update last used timestamp and increment request count
    const { error: updateError } = await supabase
      .from('api_keys')
      .update({
        last_used_at: new Date().toISOString(),
        last_used_ip: request.headers.get('x-forwarded-for') || 'unknown',
        total_requests: (apiKeyData.total_requests || 0) + 1
      })
      .eq('id', apiKeyData.id);

    if (updateError) {
      console.error('Error updating API key usage:', updateError);
      // Don't fail the request for this error
    }

    // Log API key usage
    await logApiKeyUsage(apiKeyData.id, apiKeyData.organization_id, request);

    return {
      isValid: true,
      organizationId: apiKeyData.organization_id,
      apiKeyId: apiKeyData.id
    };

  } catch (error) {
    console.error('Error validating API key:', error);
    return { isValid: false, error: 'Internal server error' };
  }
}

async function logApiKeyUsage(
  apiKeyId: string,
  organizationId: string,
  request: NextRequest
) {
  try {
    const { error } = await supabase
      .from('api_key_usage_logs')
      .insert({
        api_key_id: apiKeyId,
        organization_id: organizationId,
        endpoint: request.nextUrl.pathname,
        method: request.method,
        ip_address: request.headers.get('x-forwarded-for') || 'unknown',
        user_agent: request.headers.get('user-agent') || 'unknown',
        request_timestamp: new Date().toISOString(),
        status_code: 200 // Will be updated by the calling function if needed
      });

    if (error) {
      console.error('Error logging API key usage:', error);
    }
  } catch (error) {
    console.error('Error in logApiKeyUsage:', error);
  }
}

interface HandlerContext {
  params: Promise<{ [key: string]: string | string[] }>;
}

export function createAuthenticatedHandler(
  handler: (request: NextRequest, context: HandlerContext, authResult: AuthResult) => Promise<NextResponse>
) {
  return async (request: NextRequest, context: HandlerContext) => {
    const authResult = await validateApiKey(request);
    
    if (!authResult.isValid) {
      return NextResponse.json(
        { 
          error: 'Authentication failed',
          message: authResult.error || 'Invalid API key'
        },
        { status: 401 }
      );
    }

    // Set organization ID in request for downstream use
    request.headers.set('x-organization-id', authResult.organizationId!);
    
    return handler(request, context, authResult);
  };
} 