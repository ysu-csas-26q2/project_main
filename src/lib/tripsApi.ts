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

  /**
   * 이미 만들어 둔 코스 일정으로 전환. 아직 만든 적 없는 코스면 trip 이 null 이고
   * 서버 상태는 바뀌지 않는다 (AI 에게 새로 요청해야 한다).
   */
  selectCourse: (token: string, id: string, courseId: string) =>
    apiFetch<{ trip: Trip | null; summary: TripSummary }>(`/api/trips/${encodeURIComponent(id)}/course`, {
      method: 'PUT',
      body: { courseId },
      token,
    }),

  remove: (token: string, id: string) =>
    apiFetch<void>(`/api/trips/${encodeURIComponent(id)}`, { method: 'DELETE', token }),
}
