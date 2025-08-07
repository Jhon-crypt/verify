'use client'

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { useRouter } from 'next/navigation'

interface User {
  id: string
  email: string
  full_name: string
  role: string
  organization_id: string
}

interface Organization {
  id: string
  business_name: string
  status: string
}

interface AuthState {
  user: User | null
  organization: Organization | null
  token: string | null
  isLoading: boolean
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>
  logout: () => void
  isAuthenticated: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

const TOKEN_KEY = 'auth_token'
const USER_KEY = 'auth_user'
const ORG_KEY = 'auth_organization'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    organization: null,
    token: null,
    isLoading: true
  })
  const router = useRouter()

  // Load stored auth data on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem(TOKEN_KEY)
      const userStr = localStorage.getItem(USER_KEY)
      const orgStr = localStorage.getItem(ORG_KEY)

      if (token && userStr && orgStr) {
        try {
          const user = JSON.parse(userStr)
          const organization = JSON.parse(orgStr)
          
          setAuthState({
            user,
            organization,
            token,
            isLoading: false
          })
        } catch (error) {
          console.error('Auth - Error parsing stored data:', error);
          // Clear invalid stored data
          localStorage.removeItem(TOKEN_KEY)
          localStorage.removeItem(USER_KEY)
          localStorage.removeItem(ORG_KEY)
          setAuthState(prev => ({ ...prev, isLoading: false }))
        }
      } else {
        setAuthState(prev => ({ ...prev, isLoading: false }))
      }
    }
  }, [])

  const login = async (email: string, password: string) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      const data = await response.json()

      if (data.success && data.data) {
        const { user, organization, token } = data.data

        // Store in localStorage
        localStorage.setItem(TOKEN_KEY, token)
        localStorage.setItem(USER_KEY, JSON.stringify(user))
        localStorage.setItem(ORG_KEY, JSON.stringify(organization))

        // Update state
        setAuthState({
          user,
          organization,
          token,
          isLoading: false
        })

        return { success: true }
      } else {
        return { success: false, error: data.error || 'Login failed' }
      }
    } catch (error) {
      console.error('Login error:', error)
      return { success: false, error: 'Network error. Please try again.' }
    }
  }

  const logout = () => {
    // Clear localStorage
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    localStorage.removeItem(ORG_KEY)

    // Reset state
    setAuthState({
      user: null,
      organization: null,
      token: null,
      isLoading: false
    })

    // Redirect to login
    router.push('/login')
  }

  const isAuthenticated = !!authState.user && !!authState.token

  const contextValue: AuthContextType = {
    ...authState,
    login,
    logout,
    isAuthenticated
  }

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// Hook for protecting routes
export function useRequireAuth() {
  const auth = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (!auth.isLoading && !auth.isAuthenticated) {
      router.push('/login')
    }
  }, [auth.isLoading, auth.isAuthenticated, router])

  return auth
} 