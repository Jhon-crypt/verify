'use client'

import { useAuth } from '@/lib/auth'
import { useCallback, useMemo } from 'react'

interface ApiClientOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH'
  body?: unknown
  headers?: Record<string, string>
}

export function useApiClient() {
  const { token, organization, isLoading } = useAuth()

  const apiCall = useCallback(async <T = unknown>(
    endpoint: string,
    options: ApiClientOptions = {}
  ): Promise<{ data: T; error?: string }> => {
    const { method = 'GET', body, headers = {} } = options

    try {
      // Check if auth is still loading
      if (isLoading) {
        console.log('API call blocked: Auth still loading');
        return {
          data: {} as T,
          error: 'Authentication loading. Please wait...'
        }
      }

      // Check if token exists
      if (!token) {
        console.log('API call blocked: No token available');
        return {
          data: {} as T,
          error: 'Authentication required. Please log in.'
        }
      }

      const requestHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
        ...headers
      }

      // Add authentication header if token exists
      requestHeaders.Authorization = `Bearer ${token}`
      console.log('API call with token:', token ? `${token.substring(0, 20)}...` : 'null');

      // Add organization context header if available
      if (organization?.id) {
        requestHeaders['x-organization-id'] = organization.id
        console.log('API call with org ID:', organization.id);
      }

      const requestOptions: RequestInit = {
        method,
        headers: requestHeaders
      }

      if (body && method !== 'GET') {
        requestOptions.body = JSON.stringify(body)
      }

      console.log(`Making ${method} request to ${endpoint} with headers:`, requestHeaders);

      const response = await fetch(endpoint, requestOptions)
      
      if (!response.ok) {
        const errorData = await response.json()
        console.error(`API Error ${response.status}:`, errorData);
        return {
          data: {} as T,
          error: errorData.error || `HTTP ${response.status}: ${response.statusText}`
        }
      }

      const data = await response.json()
      return { data }
    } catch (error) {
      console.error('API call failed:', error)
      return {
        data: {} as T,
        error: error instanceof Error ? error.message : 'Network error occurred'
      }
    }
  }, [token, organization?.id, isLoading])

  return useMemo(() => ({
    get: <T = unknown>(endpoint: string, headers?: Record<string, string>) =>
      apiCall<T>(endpoint, { method: 'GET', headers }),
    
    post: <T = unknown>(endpoint: string, body?: unknown, headers?: Record<string, string>) =>
      apiCall<T>(endpoint, { method: 'POST', body, headers }),
    
    put: <T = unknown>(endpoint: string, body?: unknown, headers?: Record<string, string>) =>
      apiCall<T>(endpoint, { method: 'PUT', body, headers }),
    
    patch: <T = unknown>(endpoint: string, body?: unknown, headers?: Record<string, string>) =>
      apiCall<T>(endpoint, { method: 'PATCH', body, headers }),
    
    delete: <T = unknown>(endpoint: string, headers?: Record<string, string>) =>
      apiCall<T>(endpoint, { method: 'DELETE', headers })
  }), [apiCall])
} 