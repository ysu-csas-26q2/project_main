import type { ChatMessage, PlannerSettings, StyleSettings, Trip, TripSummary } from '@/types'
import { apiFetch } from './api'

export interface AiChatRequest {
  /** 이어갈 여행(대화). null 이면 서버가 새 여행을 만든다 */
  tripId: string | null
  text: string
  /** 설정 · AI 플래너 응답 + 여행 스타일 및 예산 — 서버가 시스템 프롬프트에 반영한다 */
  preferences: Pick<PlannerSettings, 'courseCount' | 'detailLevel'> & StyleSettings
}

export interface AiChatResponse {
  tripId: string
  /** 서버가 저장한 사용자 메시지 (id 포함) */
  userMessage: ChatMessage
  message: ChatMessage
  /** 일정이 새로 만들어졌거나 바뀌었을 때만 채워진다 */
  trip: Trip | null
  /** 사이드바 갱신용 */
  summary: TripSummary
}

export const aiApi = {
  chat: (token: string, input: AiChatRequest) =>
    apiFetch<AiChatResponse>('/api/ai/chat', { method: 'POST', body: input, token }),
}
