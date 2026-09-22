import { formatTimeKo, formatWon } from './format'
import type {
  DetailLevel,
  FontSizePreference,
  HistoryRetention,
  LocationPermission,
  Settings,
  ThemePreference,
  TravelPace,
  TravelStyle,
} from '@/types'

export const STYLE_LABEL: Record<TravelStyle, string> = {
  food: '맛집',
  nature: '자연',
  culture: '문화',
  rest: '휴식',
}

export const PACE_LABEL: Record<TravelPace, string> = {
  relaxed: '여유롭게',
  normal: '보통',
  packed: '알차게',
}

export const DETAIL_LABEL: Record<DetailLevel, string> = {
  brief: '간단히',
  normal: '적당히',
  detailed: '자세히',
}

export const THEME_LABEL: Record<ThemePreference, string> = {
  light: '라이트',
  dark: '다크',
  system: '시스템',
}

export const FONT_LABEL: Record<FontSizePreference, string> = {
  small: '작게',
  medium: '보통',
  large: '크게',
}

export const LOCATION_LABEL: Record<LocationPermission, string> = {
  'while-using': '사용 중 허용',
  ask: '묻기',
  deny: '허용 안 함',
}

export const RETENTION_LABEL: Record<HistoryRetention, string> = {
  '30d': '30일',
  '90d': '90일',
  forever: '계속 보관',
}

/** 설정 홈 카드에 노출할 한 줄 요약 */
export function summarize(settings: Settings) {
  const { departure, style, planner, notification, appearance, privacy, security } =
    settings

  return {
    departure: `${departure.origin} / ${departure.preferredTransport.join(' · ') || '선택 없음'}`,
    style: `${style.styles.map((s) => STYLE_LABEL[s]).join(' · ') || '선택 없음'} / ${PACE_LABEL[style.pace]}`,
    styleBudget: `${formatWon(style.budgetMin)} ~ ${formatWon(style.budgetMax)}`,
    planner: `코스 ${planner.courseCount}개 / ${DETAIL_LABEL[planner.detailLevel]}`,
    notification: [
      notification.schedule ? '일정' : null,
      notification.recommendation ? '추천' : null,
      notification.security ? '보안' : null,
    ]
      .filter(Boolean)
      .join(' · ') || '모두 꺼짐',
    notificationTime: `출발 ${notification.leadDays}일 전 · ${formatTimeKo(notification.time)}`,
    appearance: `${THEME_LABEL[appearance.theme]} / ${FONT_LABEL[appearance.fontSize]}`,
    privacy: `${LOCATION_LABEL[privacy.locationPermission]} / ${RETENTION_LABEL[privacy.historyRetention]}`,
    security: security.twoFactor ? '2단계 인증 사용' : '2단계 인증 꺼짐',
  }
}
