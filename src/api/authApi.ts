import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios'

declare module 'axios' {
  interface InternalAxiosRequestConfig {
    _retry?: boolean
  }
}

export interface UserProfile {
  id: string
  username: string
  email: string
  fullName: string | null
  profileImage: string | null
  bio: string | null
  createdAt: string
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  user: UserProfile
}

export interface RegisterPayload {
  username: string
  email: string
  password: string
  fullName: string
}

export interface LoginPayload {
  email: string
  password: string
}

export interface ProfileUpdatePayload {
  username: string
  email: string
  fullName: string | null
  profileImage: string | null
  bio: string | null
}

export interface ContributionSummary {
  modules: number
  resources: number
  comments: number
}

const configuredBackendOrigin = import.meta.env.VITE_BACKEND_ORIGIN
if (import.meta.env.PROD && !configuredBackendOrigin) {
  throw new Error('Set VITE_BACKEND_ORIGIN to the HTTPS URL of the deployed backend.')
}

export const backendOrigin = new URL(configuredBackendOrigin || 'http://localhost:8080').origin
if (import.meta.env.PROD && new URL(backendOrigin).protocol !== 'https:') {
  throw new Error('VITE_BACKEND_ORIGIN must use HTTPS in production.')
}

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ||
  (import.meta.env.DEV ? '/api' : `${backendOrigin}/api`)
if (import.meta.env.PROD && new URL(apiBaseUrl, backendOrigin).protocol !== 'https:') {
  throw new Error('VITE_API_BASE_URL must use HTTPS in production.')
}

export const api = axios.create({
  baseURL: apiBaseUrl,
  headers: { 'Content-Type': 'application/json' },
})

let accessToken: string | null = null
let refreshToken: string | null = null
let refreshInFlight: Promise<AuthResponse> | null = null
let refreshHandler: ((auth: AuthResponse | null) => void) | null = null

api.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`)
  } else {
    config.headers.delete('Authorization')
  }
  return config
})

api.interceptors.response.use((response) => response, async (error: AxiosError) => {
  const config: InternalAxiosRequestConfig | undefined = error.config
  const url = config?.url ?? ''
  if (error.response?.status !== 401 || !config || config._retry ||
      url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/refresh') ||
      !refreshToken) {
    throw error
  }

  config._retry = true
  try {
    if (!refreshInFlight) {
      refreshInFlight = axios.post<AuthResponse>(`${api.defaults.baseURL}/auth/refresh`, { refreshToken })
        .then((response) => response.data)
        .finally(() => { refreshInFlight = null })
    }
    const refreshed = await refreshInFlight
    refreshHandler?.(refreshed)
    config.headers.set('Authorization', `Bearer ${refreshed.accessToken}`)
    return await api.request(config)
  } catch (refreshError) {
    refreshHandler?.(null)
    throw refreshError
  }
})

export function updateTokens(auth: AuthResponse | null) {
  accessToken = auth?.accessToken ?? null
  refreshToken = auth?.refreshToken ?? null
}

export function setRefreshHandler(handler: ((auth: AuthResponse | null) => void) | null) {
  refreshHandler = handler
}

export const authApi = {
  async register(payload: RegisterPayload) {
    const response = await api.post<AuthResponse>('/auth/register', payload)
    return response.data
  },

  async login(payload: LoginPayload) {
    const response = await api.post<AuthResponse>('/auth/login', payload)
    return response.data
  },

  async logout(refreshToken: string) {
    await api.post('/auth/logout', { refreshToken })
  },

  async refresh(refreshToken: string) {
    const response = await api.post<AuthResponse>('/auth/refresh', { refreshToken })
    return response.data
  },

  async getProfile() {
    const response = await api.get<UserProfile>('/users/me')
    return response.data
  },

  async updateProfile(payload: ProfileUpdatePayload) {
    const response = await api.patch<UserProfile>('/users/me', payload)
    return response.data
  },

  async getContributions() {
    const response = await api.get<ContributionSummary>('/users/me/contributions')
    return response.data
  },
}
