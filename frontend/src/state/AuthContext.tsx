import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { authenticate, getCurrentUser } from '../api'

export type AuthMode = 'login' | 'register'

interface AuthState {
  email: string | null
  displayName: string | null
  token: string | null
  isRestoring: boolean
  signIn: (email: string, password: string, mode: AuthMode) => Promise<void>
  signOut: () => void
}

const AuthContext = createContext<AuthState | undefined>(undefined)
const EMAIL_STORAGE_KEY = 'bill.auth.email'
const TOKEN_STORAGE_KEY = 'bill.auth.token'

function nameFromEmail(email: string): string {
  const handle = email.split('@')[0] ?? email
  const cleaned = handle.replace(/[._-]+/g, ' ').trim()
  if (!cleaned) return 'there'
  return cleaned
    .split(' ')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState<string | null>(null)
  const [token, setToken] = useState<string | null>(null)
  const [isRestoring, setIsRestoring] = useState(true)

  useEffect(() => {
    let active = true
    const storedToken = window.localStorage.getItem(TOKEN_STORAGE_KEY)

    if (!storedToken) {
      setIsRestoring(false)
      return () => { active = false }
    }

    getCurrentUser(storedToken)
      .then((user) => {
        if (!active) return
        setToken(storedToken)
        setEmail(user.email)
        window.localStorage.setItem(EMAIL_STORAGE_KEY, user.email)
      })
      .catch(() => {
        if (!active) return
        window.localStorage.removeItem(TOKEN_STORAGE_KEY)
        window.localStorage.removeItem(EMAIL_STORAGE_KEY)
      })
      .finally(() => {
        if (active) setIsRestoring(false)
      })

    return () => { active = false }
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      email,
      displayName: email ? nameFromEmail(email) : null,
      token,
      isRestoring,
      signIn: async (nextEmail: string, password: string, mode: AuthMode) => {
        const normalized = nextEmail.trim().toLowerCase()
        const response = await authenticate(mode, normalized, password)
        window.localStorage.setItem(EMAIL_STORAGE_KEY, response.user.email)
        window.localStorage.setItem(TOKEN_STORAGE_KEY, response.access_token)
        setToken(response.access_token)
        setEmail(response.user.email)
      },
      signOut: () => {
        window.localStorage.removeItem(EMAIL_STORAGE_KEY)
        window.localStorage.removeItem(TOKEN_STORAGE_KEY)
        setToken(null)
        setEmail(null)
      },
    }),
    [email, token, isRestoring],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
