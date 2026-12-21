import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from 'react'
import {
  authApi,
  backendOrigin,
  setRefreshHandler,
  updateTokens,
  type AuthResponse,
  type LoginPayload,
  type ProfileUpdatePayload,
  type RegisterPayload,
} from '../api/authApi'
import { AuthContext } from './context'

const SESSION_KEY = 'webhead.auth'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isAuthResponse(value: unknown): value is AuthResponse {
  if (!isRecord(value) || !isRecord(value.user)) return false

  return (
    typeof value.accessToken === 'string' &&
    typeof value.refreshToken === 'string' &&
    typeof value.user.id === 'string' &&
    typeof value.user.username === 'string' &&
    typeof value.user.email === 'string'
  )
}

function readSession(): AuthResponse | null {
  const stored = sessionStorage.getItem(SESSION_KEY)
  if (!stored) return null

  try {
    const parsed: unknown = JSON.parse(stored)
    if (isAuthResponse(parsed)) {
      updateTokens(parsed)
      return parsed
    }
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
  }

  sessionStorage.removeItem(SESSION_KEY)
  return null
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [auth, setAuth] = useState<AuthResponse | null>(readSession)

  const saveAuth = useCallback((nextAuth: AuthResponse | null) => {
    setAuth(nextAuth)
    updateTokens(nextAuth)
    if (nextAuth) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify(nextAuth))
    } else {
      sessionStorage.removeItem(SESSION_KEY)
    }
  }, [])

  const login = useCallback(
    async (payload: LoginPayload) => saveAuth(await authApi.login(payload)),
    [saveAuth],
  )

  const register = useCallback(
    async (payload: RegisterPayload) => saveAuth(await authApi.register(payload)),
    [saveAuth],
  )

  const updateProfile = useCallback(async (payload: ProfileUpdatePayload) => {
    const updatedUser = await authApi.updateProfile(payload)
    if (auth) saveAuth({ ...auth, user: updatedUser })
  }, [auth, saveAuth])

  const logout = useCallback(async () => {
    const token = auth?.refreshToken
    try {
      if (token) await authApi.logout(token)
    } finally {
      saveAuth(null)
    }
  }, [auth, saveAuth])

  useEffect(() => {
    updateTokens(auth)
    setRefreshHandler(saveAuth)
    return () => setRefreshHandler(null)
  }, [auth, saveAuth])

  useEffect(() => {
    function receiveOAuthMessage(event: MessageEvent<unknown>) {
      if (event.origin !== backendOrigin || !isRecord(event.data)) return
      if (event.data.type !== 'webhead:oauth-success') return
      if (isAuthResponse(event.data.payload)) saveAuth(event.data.payload)
    }

    window.addEventListener('message', receiveOAuthMessage)
    return () => window.removeEventListener('message', receiveOAuthMessage)
  }, [saveAuth])

  const value = useMemo(
    () => ({ auth, login, register, updateProfile, logout }),
    [auth, login, register, updateProfile, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
