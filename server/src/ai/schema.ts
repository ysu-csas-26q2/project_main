/**
 * Claude 구조화 출력(output_config.format = json_schema)용 스키마.
 *
 * 프론트 `src/types/index.ts` 의 Trip 과 1:1 로 맞추되, 서버가 채우는 값(각종 id)은
 * 모델에게 요구하지 않는다. 구조화 출력 제약:
 *  - 모든 object 에 additionalProperties: false
 *  - minimum/maximum, minLength 같은 수치 제약은 사용 불가 → description 으로 안내
 *  - 선택 필드는 anyOf(null) 로 표현하고 required 에 포함
 */

export const TRANSPORT_MODES = [
  'KTX',
  '고속버스',
  '지하철',
  '항공',
  '버스',
  '무궁화',
  '기차',
  '택시',
  '도보',
] as const
export type TransportMode = (typeof TRANSPORT_MODES)[number]

export const ACTIVITY_KINDS = [
  'move',
  'arrive',
  'lunch',
  'dinner',
  'walk',
  'stay',
  'activity',
] as const
export type ActivityKind = (typeof ACTIVITY_KINDS)[number]

/* ----------------------------- 모델이 내려주는 원본 형태 ----------------------------- */

export interface AiCourse {
  badge: string
  name: string
  tagline: string
  highlights: string[]
  pricePerPerson: number
}

export interface AiActivity {
  time: string
  kind: ActivityKind
  label: string
  title: string
  description: string | null
  transport: TransportMode | null
  durationMin: number | null
}

export interface AiRouteLeg {
  time: string
  from: string
  to: string
  transport: TransportMode
  durationMin: number
}

export interface AiDayPlan {
  day: number
  date: string
  distanceKm: number
  activities: AiActivity[]
  route: AiRouteLeg[]
}

export interface AiPlace {
  order: number
  name: string
  x: number
  y: number
  day: number
  legIcon: string | null
}

export interface AiBudgetLine {
  icon: string
  label: string
  amount: number
}

export interface AiChecklistItem {
  icon: string
  category: string
  text: string
}

export interface AiTrainInfo {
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

export interface AiTrip {
  destination: string
  title: string
  selectedCourseBadge: string
  courses: AiCourse[]
  startDate: string
  endDate: string
  nights: number
  travelerCount: number
  days: AiDayPlan[]
  places: AiPlace[]
  budget: AiBudgetLine[]
  checklist: AiChecklistItem[]
  train: AiTrainInfo
  totalDistanceKm: number
  totalMoveMinutes: number
}

export interface AiStructuredReply {
  reply: string
  hint: string | null
  confirmation: string | null
  /** 'none' 이면 trip 은 null, 'replace' 면 trip 전체를 새 값으로 교체 */
  tripAction: 'none' | 'replace'
  trip: AiTrip | null
}

/* ----------------------------- JSON Schema ----------------------------- */

const str = (description?: string) => ({ type: 'string', ...(description ? { description } : {}) })
const num = (description?: string) => ({ type: 'number', ...(description ? { description } : {}) })
const int = (description?: string) => ({ type: 'integer', ...(description ? { description } : {}) })
const nullable = (schema: Record<string, unknown>) => ({ anyOf: [schema, { type: 'null' }] })
const obj = (properties: Record<string, unknown>) => ({
  type: 'object',
  properties,
  required: Object.keys(properties),
  additionalProperties: false,
})
const arr = (items: Record<string, unknown>, description?: string) => ({
  type: 'array',
  items,
  ...(description ? { description } : {}),
})

const courseSchema = obj({
  badge: str("코스 라벨. 'A', 'B', 'C' 순서로 한 글자 대문자"),
  name: str("코스 이름. 예: '힐링 & 여유'"),
  tagline: str('코스를 한 문장으로 설명하는 부제'),
  highlights: arr(str(), '대표 장소 2~4개'),
  pricePerPerson: int('1인 예상 비용(원). 교통+숙박+식비+체험 합계'),
})

const activitySchema = obj({
  time: str("'09:00' 형식 24시간 표기"),
  kind: { type: 'string', enum: [...ACTIVITY_KINDS] },
  label: str("타임라인 소제목. 예: '점심', '도착 · 오전', 'KTX 이동'"),
  title: str('활동 제목'),
  description: nullable(str('한 줄 설명. 없으면 null')),
  transport: nullable({ type: 'string', enum: [...TRANSPORT_MODES] }),
  durationMin: nullable(int('이동/활동 소요 시간(분). 없으면 null')),
})

const routeLegSchema = obj({
  time: str("출발 시각 '09:30'"),
  from: str('출발 장소'),
  to: str('도착 장소'),
  transport: { type: 'string', enum: [...TRANSPORT_MODES] },
  durationMin: int('이동 시간(분)'),
})

const daySchema = obj({
  day: int('1부터 시작하는 일차'),
  date: str("'11.03 (화)' 형식"),
  distanceKm: num('그날 총 이동 거리(km), 소수 1자리'),
  activities: arr(activitySchema, '시간 순서대로 4~6개'),
  route: arr(routeLegSchema, '그날 장소 간 이동 구간을 시간순으로'),
})

const placeSchema = obj({
  order: int('전체 여행에서의 방문 순서. 1부터'),
  name: str('장소 이름'),
  x: num('지도 가로 위치. 0~100 사이 비율. 실제 지리적 상대 위치를 대략 반영'),
  y: num('지도 세로 위치. 0~100 사이 비율. 위(북)가 0'),
  day: int('방문 일차'),
  legIcon: nullable(str("다음 장소로 이동하는 수단 이모지. 예: '🚌', '🚕', '🚶‍♀️'. 마지막 장소는 null")),
})

const budgetLineSchema = obj({
  icon: str("항목 이모지. 예: '🚅', '🏨', '🍽', '🎭'"),
  label: str("항목 이름. 예: 'KTX (왕복)', '숙박 (2박)'"),
  amount: int('금액(원). 여행자 전체 기준'),
})

const checklistItemSchema = obj({
  icon: str('이모지'),
  category: str("'날씨', '교통', '숙소', '준비물' 등"),
  text: str('짧은 안내 문구'),
})

const trainSchema = obj({
  fromStation: str('출발역/터미널/공항'),
  departure: str("'08:00'"),
  toStation: str('도착역/터미널/공항'),
  arrival: str("'10:18'"),
  duration: str("'2시간 18분'"),
  trainNo: str("교통편 이름. 예: 'KTX 101호 직통', '프리미엄 고속버스'"),
  status: str("'예매 필요', '정상 운행' 등 한 줄 상태"),
  transfer: str("도착 후 환승 안내 제목. 예: '환승: 지하철 1호선'"),
  transferDetail: str('환승 상세. 소요 시간·요금 포함'),
})

const tripSchema = obj({
  destination: str("목적지 지역 이름. 예: '부산', '경주'"),
  title: str('여행 제목. 선택된 코스의 tagline 과 같게'),
  selectedCourseBadge: str('현재 선택된 코스의 badge'),
  courses: arr(courseSchema, '코스 후보 3개 (A, B, C)'),
  startDate: str("'2026.11.03' 형식"),
  endDate: str("'11.05' 형식 (연도 생략)"),
  nights: int('숙박 일수. 당일치기는 0'),
  travelerCount: int('여행 인원'),
  days: arr(daySchema, 'nights + 1 개의 일자 계획'),
  places: arr(placeSchema, '모든 일차의 주요 장소를 방문 순서대로'),
  budget: arr(budgetLineSchema, '예산 항목 3~5개'),
  checklist: arr(checklistItemSchema, '체크리스트 3~5개'),
  train: trainSchema,
  totalDistanceKm: num('days.distanceKm 의 합'),
  totalMoveMinutes: int('모든 route.durationMin 의 합'),
})

export const structuredReplySchema = obj({
  reply: str('사용자에게 보여줄 답변. 한국어, 존댓말, 2~3문장 이내'),
  hint: nullable(str('💡 로 표시할 다음 행동 힌트. 없으면 null')),
  confirmation: nullable(str("일정을 바꿨을 때 '2일차 점심 자갈치시장 수정 완료' 같은 확인 문구. 없으면 null")),
  tripAction: {
    type: 'string',
    enum: ['none', 'replace'],
    description: "일정을 새로 만들거나 수정했으면 'replace', 단순 대화/질문 응답이면 'none'",
  },
  trip: nullable(tripSchema),
})
