import type { Settings } from '@/types'

export const defaultSettings: Settings = {
  departure: {
    origin: '서울 · 강남역',
    preferredTransport: ['KTX', '지하철'],
  },
  style: {
    styles: ['nature'],
    pace: 'relaxed',
    budgetMin: 80_000,
    budgetMax: 150_000,
  },
  planner: {
    courseCount: 3,
    detailLevel: 'normal',
    includeRouteInfo: true,
  },
  notification: {
    schedule: true,
    recommendation: false,
    security: true,
    leadDays: 1,
    time: '09:00',
  },
  appearance: {
    theme: 'system',
    fontSize: 'medium',
    highContrast: false,
  },
  privacy: {
    locationPermission: 'while-using',
    historyRetention: '90d',
  },
  security: {
    twoFactor: true,
  },
}

/** 설정 사이드바 · 좌측 내비게이션 */
export interface SettingsNavItem {
  to: string
  label: string
  /** 설정 홈 카드에 노출되는 현재 값 요약 키 */
  danger?: boolean
}

export const settingsNav: SettingsNavItem[] = [
  { to: '/settings', label: '설정 홈' },
  { to: '/settings/departure', label: '기본 출발지 및 교통' },
  { to: '/settings/style', label: '여행 스타일 및 예산' },
  { to: '/settings/planner', label: 'AI 플래너 응답' },
  { to: '/settings/notifications', label: '알림' },
  { to: '/settings/appearance', label: '외관 및 접근성' },
  { to: '/settings/privacy', label: '개인정보 및 데이터' },
  { to: '/settings/security', label: '보안 및 비밀번호' },
  { to: '/settings/logout', label: '로그아웃' },
  { to: '/settings/delete-account', label: '계정 삭제', danger: true },
]
