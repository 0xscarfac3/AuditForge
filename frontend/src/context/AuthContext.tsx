import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterInput,
  UpdateProfileInput,
  User,
} from '@/types'
import { USE_MOCK_API } from '@/lib/api-client'
import { authService } from '@/services/auth'
import { MOCK_USER } from '@/services/mocks/data'

const DEMO_SIGNED_OUT_KEY = 'auditforge.demo.signed-out'

interface AuthContextValue {
  user: User | null
  isAuthenticated: boolean
  authNotice: string | null
  login: (input: LoginInput) => Promise<User>
  register: (input: RegisterInput) => Promise<User>
  logout: () => Promise<void>
  updateProfile: (input: UpdateProfileInput) => Promise<User>
  changePassword: (input: ChangePasswordInput) => Promise<void>
  clearAuthNotice: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

function readDemoSignedOut(): boolean {
  try {
    return window.sessionStorage.getItem(DEMO_SIGNED_OUT_KEY) === '1'
  } catch {
    return false
  }
}

function writeDemoSignedOut(signedOut: boolean): void {
  try {
    if (signedOut) window.sessionStorage.setItem(DEMO_SIGNED_OUT_KEY, '1')
    else window.sessionStorage.removeItem(DEMO_SIGNED_OUT_KEY)
  } catch {
    // Browser privacy settings may block storage. The in-memory session still works.
  }
}

function getInitialUser(): User | null {
  const autoLogin =
    USE_MOCK_API && import.meta.env.VITE_DEMO_AUTO_LOGIN !== 'false' && !readDemoSignedOut()
  return autoLogin ? { ...MOCK_USER } : null
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(getInitialUser)
  const [authNotice, setAuthNotice] = useState<string | null>(null)

  useEffect(() => {
    const handleUnauthorized = () => {
      setUser(null)
      setAuthNotice('Your session expired. Sign in again to continue.')
    }
    window.addEventListener('auditforge:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('auditforge:unauthorized', handleUnauthorized)
  }, [])

  const login = useCallback(async (input: LoginInput) => {
    const authenticatedUser = await authService.login(input)
    writeDemoSignedOut(false)
    setAuthNotice(null)
    setUser(authenticatedUser)
    return authenticatedUser
  }, [])

  const register = useCallback(async (input: RegisterInput) => {
    const authenticatedUser = await authService.register(input)
    writeDemoSignedOut(false)
    setAuthNotice(null)
    setUser(authenticatedUser)
    return authenticatedUser
  }, [])

  const logout = useCallback(async () => {
    await authService.logout()
    if (USE_MOCK_API) writeDemoSignedOut(true)
    setUser(null)
    setAuthNotice(null)
  }, [])

  const updateProfile = useCallback(async (input: UpdateProfileInput) => {
    const updatedUser = await authService.updateProfile(input)
    setUser(updatedUser)
    return updatedUser
  }, [])

  const changePassword = useCallback(async (input: ChangePasswordInput) => {
    await authService.changePassword(input)
  }, [])

  const clearAuthNotice = useCallback(() => setAuthNotice(null), [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      authNotice,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
      clearAuthNotice,
    }),
    [
      user,
      authNotice,
      login,
      register,
      logout,
      updateProfile,
      changePassword,
      clearAuthNotice,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
