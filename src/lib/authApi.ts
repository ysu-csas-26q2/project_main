import type { User } from '@/types'
import { apiFetch } from './api'

export interface AuthResponse {
  token: string
  user: User
}

export const authApi = {
  signup: (input: { name: string; email: string; password: string }) =>
    apiFetch<AuthResponse>('/api/auth/signup', { method: 'POST', body: input }),

  login: (input: { email: string; password: string }) =>
    apiFetch<AuthResponse>('/api/auth/login', { method: 'POST', body: input }),

  me: (token: string) => apiFetch<{ user: User }>('/api/auth/me', { token }),

  deleteAccount: (token: string) =>
    apiFetch<void>('/api/auth/me', { method: 'DELETE', token }),
}
