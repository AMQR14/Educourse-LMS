'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { apiRequest, clearAccessToken, getAccessToken, saveAccessToken } from './api'

export type UserRole = 'admin' | 'guru' | 'siswa'

export type AuthUser = {
  id: number
  nama: string
  email: string
  nis: string | null
  nik: string | null
  role: string
  profile_picture?: string | null
}

type LoginResponse = {
  message: string
  user: AuthUser
  token: string
}

type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated' | 'error'

type AuthContextValue = {
  user: AuthUser | null
  status: AuthStatus
  error: string | null
  login: (email: string, password: string) => Promise<AuthUser>
  logout: () => Promise<void>
  refreshSession: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export const dashboardPathByRole: Record<UserRole, string> = {
  admin: '/admin',
  guru: '/guru',
  siswa: '/siswa',
}

export function isUserRole(role: string): role is UserRole {
  return role === 'admin' || role === 'guru' || role === 'siswa'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>('checking')
  const [error, setError] = useState<string | null>(null)

  const refreshSession = useCallback(async () => {
    if (!getAccessToken()) {
      setUser(null)
      setStatus('unauthenticated')
      setError(null)
      return
    }

    setStatus('checking')
    setError(null)
    try {
      const currentUser = await apiRequest<AuthUser>('/me')
      setUser(currentUser)
      setStatus('authenticated')
    } catch (requestError) {
      if (!getAccessToken()) {
        setUser(null)
        setStatus('unauthenticated')
        return
      }
      setStatus('error')
      setError(requestError instanceof Error ? requestError.message : 'Sesi tidak dapat diperiksa.')
    }
  }, [])

  useEffect(() => {
    void refreshSession()
    const onUnauthorized = () => {
      setUser(null)
      setStatus('unauthenticated')
      setError(null)
    }
    window.addEventListener('mylms:unauthorized', onUnauthorized)
    return () => window.removeEventListener('mylms:unauthorized', onUnauthorized)
  }, [refreshSession])

  const login = useCallback(async (email: string, password: string) => {
    const result = await apiRequest<LoginResponse>('/login', {
      method: 'POST',
      authenticated: false,
      body: { email, password },
    })

    if (!result.token || !result.user || !isUserRole(result.user.role)) {
      throw new Error('Respons login tidak berisi token atau role pengguna yang dikenali.')
    }

    saveAccessToken(result.token)
    setUser(result.user)
    setStatus('authenticated')
    setError(null)
    return result.user
  }, [])

  const logout = useCallback(async () => {
    await apiRequest<{ message: string }>('/logout', { method: 'POST' })
    clearAccessToken()
    setUser(null)
    setStatus('unauthenticated')
    setError(null)
  }, [])

  const value = useMemo(
    () => ({ user, status, error, login, logout, refreshSession }),
    [user, status, error, login, logout, refreshSession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth harus digunakan di dalam AuthProvider.')
  return context
}
