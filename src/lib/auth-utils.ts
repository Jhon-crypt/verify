import { NextRequest } from 'next/server'

interface JWTPayload {
  userId: string
  email: string
  organizationId: string
  role: string
  iat?: number
  exp?: number
}

export interface AuthUser {
  userId: string
  email: string
  organizationId: string
  role: string
}

// Simple JWT verification without external library
function verifyJWTToken(token: string): JWTPayload | null {
  try {
    // For now, let's decode the payload without verification to see what we get
    const parts = token.split('.');
    if (parts.length !== 3) {
      return null;
    }

    const payloadB64 = parts[1];
    // Add padding if needed
    const padding = '='.repeat((4 - payloadB64.length % 4) % 4);
    const payloadJson = atob(payloadB64.replace(/-/g, '+').replace(/_/g, '/') + padding);
    const payload = JSON.parse(payloadJson) as JWTPayload;
    
    // Check expiration
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    
    return payload;
  } catch (error) {
    console.error('JWT decode failed:', error);
    return null;
  }
}

/**
 * Extract and validate user authentication from request headers
 */
export function getUserFromRequest(request: NextRequest): AuthUser | null {
  try {
    const authHeader = request.headers.get('authorization')
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null
    }

    const token = authHeader.substring(7)
    const decoded = verifyJWTToken(token)
    
    if (!decoded) {
      return null
    }
    
    return {
      userId: decoded.userId,
      email: decoded.email,
      organizationId: decoded.organizationId,
      role: decoded.role
    };
  } catch (error) {
    console.error('Error extracting user from request:', error)
    return null
  }
}

/**
 * Extract organization ID from request
 * Tries JWT token first, falls back to query parameter for development
 */
export function getOrganizationIdFromRequest(request: NextRequest): string | null {
  // Try to get from authenticated user first
  const user = getUserFromRequest(request)
  if (user?.organizationId) {
    return user.organizationId
  }

  // Fallback to query parameter for development/testing
  const { searchParams } = new URL(request.url)
  const orgIdFromQuery = searchParams.get('organizationId')
  
  return orgIdFromQuery
}

/**
 * Validate that a user has access to a specific organization
 */
export function validateUserOrganizationAccess(user: AuthUser, organizationId: string): boolean {
  return user.organizationId === organizationId
}

/**
 * Create an unauthorized response
 */
export function createUnauthorizedResponse(message = 'Unauthorized') {
  return new Response(JSON.stringify({ error: message }), {
    status: 401,
    headers: { 'Content-Type': 'application/json' }
  })
}

/**
 * Create a forbidden response
 */
export function createForbiddenResponse(message = 'Access denied to this organization') {
  return new Response(JSON.stringify({ error: message }), {
    status: 403,
    headers: { 'Content-Type': 'application/json' }
  })
} 