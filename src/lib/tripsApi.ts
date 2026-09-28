import type { ChatMessage, Trip, TripSummary } from '@/types'
import { apiFetch } from './api'

export interface TripDetail {
  summary: TripSummary
  trip: Trip | null
  messages: ChatMessage[]
}

export const tripsApi = {
  /** 내 여행 목록 (최근 수정 순) */
  list: (token: string) => apiFetch<{ trips: TripSummary[] }>('/api/trips', { token }),

  /** 여행 1개 + 대화 이력 */
  get: (token: string, id: string) =>
    apiFetch<TripDetail>(`/api/trips/${encodeURIComponent(id)}`, { token }),

  setBookmarked: (token: string, id: string, bookmarked: boolean) =>
    apiFetch<{ summary: TripSummary }>(`/api/trips/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: { bookmarked },
      token,
    }),

  remove: (token: string, id: string) =>
    apiFetch<void>(`/api/trips/${encodeURIComponent(id)}`, { method: 'DELETE', token }),
}
