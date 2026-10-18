import type { DepartureSettings } from '@/types'
import { apiFetch } from './api'

/** 서버에 저장하는 출발지 정보 (선호 교통은 아직 브라우저에만 저장) */
export type ServerDeparture = Pick<DepartureSettings, 'origin' | 'originLocation'>

export const settingsApi = {
  /** 저장한 적 없으면 departure 가 null */
  getDeparture: (token: string) =>
    apiFetch<{ departure: ServerDeparture | null }>('/api/settings/departure', { token }),

  saveDeparture: (token: string, departure: ServerDeparture) =>
    apiFetch<{ departure: ServerDeparture }>('/api/settings/departure', {
      method: 'PUT',
      body: departure,
      token,
    }),
}
