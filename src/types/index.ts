/* ------------------------------------------------------------------
 * 앱 전역 도메인 타입
 * ------------------------------------------------------------------ */

export interface User {
  id: string
  name: string
  email: string
  avatarEmoji: string
}

/* ----------------------------- 여행 ----------------------------- */

export type TransportMode = 'KTX' | '고속버스' | '지하철' | '항공' | '버스' | '무궁화' | '기차' | '택시' | '도보'

/** 사이드바의 최근 검색 / 북마크 항목 (서버 GET /api/trips 응답과 동일) */
export interface TripSummary {
  id: string
  emoji: string
  title: string
  /** "KTX · 11월 3일 출발" 처럼 표시되는 보조 설명 */
  meta: string
  bookmarked: boolean
  /** 일정이 만들어졌는지. false 면 아직 대화만 있는 상태 */
  hasPlan: boolean
  /** ISO 문자열 */
  updatedAt: string
}

/** AI가 제안하는 코스 후보 (A/B/C) */
export interface CourseOption {
  id: string
  /** 'A' | 'B' | 'C' 같은 라벨 */
  badge: string
  name: string
  highlights: string[]
  pricePerPerson: number
  tagline: string
}

export type ActivityKind =
  | 'move'
  | 'arrive'
  | 'lunch'
  | 'dinner'
  | 'walk'
  | 'stay'
  | 'activity'

export interface Activity {
  id: string
  time: string
  kind: ActivityKind
  /** "점심", "도착 · 오전" 처럼 타임라인에 붙는 소제목 */
  label: string
  title: string
  description?: string
  transport?: TransportMode
  durationMin?: number
}

export interface DayPlan {
  day: number
  date: string
  activities: Activity[]
  /** 동선 요약 (지도 뷰에서 사용) */
  route: RouteLeg[]
  /** 그 날의 총 이동 거리 (km) */
  distanceKm: number
}

export interface RouteLeg {
  id: string
  time: string
  from: string
  to: string
  transport: TransportMode
  durationMin: number
}

/** 지도에 찍히는 장소 핀 */
export interface MapPlace {
  id: string
  order: number
  name: string
  /** 0~100 비율 좌표 (지도 SVG 뷰박스 기준) — 구글지도 좌표가 없을 때의 폴백 */
  x: number
  y: number
  /**
   * 실제 위도/경도. AI 가 추정한 값을 서버가 Google Geocoding 으로 보정한다.
   * 구글지도 연동 이전에 저장된 여행에는 없을 수 있다.
   */
  lat?: number
  lng?: number
  /** Geocoding 으로 확인된 주소 (있을 때만) */
  address?: string
  day: number
  /** 다음 장소로 이동할 때의 수단 아이콘 */
  legIcon?: string
}

export interface BudgetLine {
  id: string
  icon: string
  label: string
  amount: number
}

export interface ChecklistItem {
  id: string
  icon: string
  category: string
  text: string
}

export interface TrainInfo {
  fromStation: string
  departure: string
  toStation: string
  arrival: string
  duration: string
  trainNo: string
  status: string
  transfer: string
  transferDetail: string
}

export interface Trip {
  id: string
  destination: string
  title: string
  courseId: string
  courses: CourseOption[]
  startDate: string
  endDate: string
  nights: number
  days: DayPlan[]
  places: MapPlace[]
  budget: BudgetLine[]
  travelerCount: number
  checklist: ChecklistItem[]
  train: TrainInfo
  totalDistanceKm: number
  totalMoveMinutes: number
}

/* ----------------------------- 채팅 ----------------------------- */

export type ChatRole = 'user' | 'ai'

export interface ChatMessage {
  id: string
  role: ChatRole
  text: string
  /** AI 메시지에 코스 후보 카드를 붙일 때 */
  courseIds?: string[]
  /** 💡 로 시작하는 도움말 말풍선 */
  hint?: string
  /** "2일차 점심 자갈치시장 수정 완료" 같은 변경 확인 배지 */
  confirmation?: string
  /** AI 응답을 기다리는 중 표시용 말풍선 */
  pending?: boolean
  /** API 실패 등으로 만들어진 안내 말풍선 (대화 이력으로 서버에 보내지 않음) */
  error?: boolean
}

/* ----------------------------- 설정 ----------------------------- */

export type ThemePreference = 'light' | 'dark' | 'system'
export type FontSizePreference = 'small' | 'medium' | 'large'
export type TravelPace = 'relaxed' | 'normal' | 'packed'
export type TravelStyle = 'food' | 'nature' | 'culture' | 'rest'
export type DetailLevel = 'brief' | 'normal' | 'detailed'
export type LocationPermission = 'while-using' | 'ask' | 'deny'
export type HistoryRetention = '30d' | '90d' | 'forever'

/** 주소 검색(카카오 우편번호) 또는 Google Places 로 고른 장소의 상세 정보 */
export interface PlaceLocation {
  /** Google placeId, 카카오 주소 검색이면 `kakao:우편번호` */
  placeId: string
  /** 표시용 이름. 예: '강남역' */
  name: string
  /** 전체 주소. 예: '서울특별시 강남구 강남대로 396' */
  address: string
  /** 우편번호 (카카오 주소 검색일 때만) */
  zonecode?: string
  /** 좌표는 카카오 주소 검색에서 오지 않으므로 Google 지오코딩이 성공했을 때만 채워진다 */
  lat?: number
  lng?: number
}

export interface DepartureSettings {
  /** 화면에 보여주는 출발지 문자열 */
  origin: string
  /** 주소 검색으로 선택했을 때 채워진다. */
  originLocation?: PlaceLocation
  preferredTransport: TransportMode[]
}

export interface StyleSettings {
  styles: TravelStyle[]
  pace: TravelPace
  budgetMin: number
  budgetMax: number
}

export interface PlannerSettings {
  courseCount: 1 | 3 | 5
  detailLevel: DetailLevel
  includeRouteInfo: boolean
}

export interface NotificationSettings {
  schedule: boolean
  recommendation: boolean
  security: boolean
  /** 출발 며칠 전 */
  leadDays: number
  /** "09:00" */
  time: string
}

export interface AppearanceSettings {
  theme: ThemePreference
  fontSize: FontSizePreference
  highContrast: boolean
}

export interface PrivacySettings {
  locationPermission: LocationPermission
  historyRetention: HistoryRetention
}

export interface SecuritySettings {
  twoFactor: boolean
}

export interface Settings {
  departure: DepartureSettings
  style: StyleSettings
  planner: PlannerSettings
  notification: NotificationSettings
  appearance: AppearanceSettings
  privacy: PrivacySettings
  security: SecuritySettings
}

/* ----------------------------- 공유 ----------------------------- */

export interface Invitee {
  id: string
  name: string
  email: string
  status: 'invited' | 'joined'
}

export type SaveScope = 'all' | 'current-day'
export type ImageFormat = 'PNG' | 'JPG'
