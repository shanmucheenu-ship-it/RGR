import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react'
import { api, getStoredToken, setStoredToken } from '../lib/api'

export interface AdminUser {
  id: number
  email: string
  name: string
  role: string
  isOwner: boolean
  last_login_at?: string
}

interface AuthContextValue {
  admin: AdminUser | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<AdminUser | null>(null)
  const [loading, setLoading] = useState(true)

  const refreshProfile = useCallback(async () => {
    try {
      const res = await api.get('/admin/auth/me')
      if (res.data?.success && res.data?.admin) {
        setAdmin(res.data.admin)
      } else {
        setAdmin(null)
      }
    } catch {
      setAdmin(null)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    const token = getStoredToken()
    if (token) {
      refreshProfile()
    } else if (typeof window !== 'undefined' && window.location.pathname.startsWith('/login')) {
      setLoading(false)
    } else {
      refreshProfile()
    }

    const onExpired = () => {
      setAdmin(null)
      setStoredToken(null)
    }
    window.addEventListener('rgr:session-expired', onExpired)
    return () => window.removeEventListener('rgr:session-expired', onExpired)
  }, [refreshProfile])

  const login = async (email: string, password: string) => {
    const res = await api.post('/admin/auth/login', { email, password })
    if (res.data?.token) {
      setStoredToken(res.data.token)
    }
    setAdmin(res.data.admin)
  }

  const logout = async () => {
    try {
      await api.post('/admin/auth/logout')
    } finally {
      setStoredToken(null)
      setAdmin(null)
    }
  }

  return (
    <AuthContext.Provider value={{ admin, loading, login, logout, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
