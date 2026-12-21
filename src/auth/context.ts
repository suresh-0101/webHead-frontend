import { createContext } from 'react'
import type { AuthResponse, LoginPayload, ProfileUpdatePayload, RegisterPayload } from '../api/authApi'

export interface AuthContextValue {
  auth: AuthResponse | null
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  updateProfile: (payload: ProfileUpdatePayload) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
