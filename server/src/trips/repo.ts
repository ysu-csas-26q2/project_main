import { randomUUID } from 'node:crypto'
import type { ClientTrip } from '../ai/convert.js'
import { pool, type ChatMessageRow, type TripRow } from '../db.js'

/* ------------------------------------------------------------------
 * 클라이언트로 내려보내는 형태 (프론트 src/types 와 동일)
 * ------------------------------------------------------------------ */

export interface TripSummary {
  id: string
  emoji: string
  title: string
  meta: string
  bookmarked: boolean
  /** 일정(data)이 있는지. false 면 아직 대화만 있는 상태 */
  hasPlan: boolean
  updatedAt: string
}

export interface ChatMessage {
  id: string
  role: 'user' | 'ai'
  text: string
  hint?: string
  confirmation?: string
  courseIds?: string[]
}

export const TITLE_MAX = 100
const HISTORY_LIMIT = 20

/* ------------------------------------------------------------------
 * 요약 계산
 * ------------------------------------------------------------------ */

const TRANSPORT_EMOJI: Record<string, string> = {
  KTX: '🚅',
  기차: '🚆',
  무궁화: '🚆',
  지하철: '🚇',
  항공: '✈️',
  고속버스: '🚌',
  버스: '🚌',
}

/** '2026.11.03' → '11월 3일' */
const formatStartDate = (startDate: string) => {
  const m = startDate.match(/(\d{1,2})\.(\d{1,2})$/)
  return m ? `${Number(m[1])}월 ${Number(m[2])}일` : startDate
}

const durationLabel = (nights: number) => (nights === 0 ? '당일치기' : `${nights}박 ${nights + 1}일`)

/** 일정에서 사이드바에 보여줄 제목을 만든다. 예: '부산 2박 3일' */
export const planTitle = (trip: ClientTrip) =>
  `${trip.destination} ${durationLabel(trip.nights)}`.slice(0, TITLE_MAX)

function parseTrip(data: string | null): ClientTrip | null {
  if (!data) return null
  try {
    return JSON.parse(data) as ClientTrip
  } catch {
    return null
  }
}

/** 사이드바 요약에 필요한 컬럼만 (목록 조회에서 무거운 course_plans 는 읽지 않는다) */
type SummaryRow = Omit<TripRow, 'course_plans'>

export function toSummary(row: SummaryRow): TripSummary {
  const trip = parseTrip(row.data)
  const bookmarked = row.bookmarked === 1

  if (!trip) {
    return {
      id: row.id,
      emoji: '💬',
      title: row.title,
      meta: bookmarked ? '대화 · 저장됨' : '대화 중',
      bookmarked,
      hasPlan: false,
      updatedAt: row.updated_at.toISOString(),
    }
  }

  const firstMove = trip.days
    .flatMap((d) => d.activities)
    .find((a) => a.kind === 'move' && a.transport)
  const transport = firstMove?.transport ?? 'KTX'

  return {
    id: row.id,
    emoji: TRANSPORT_EMOJI[transport] ?? '🧭',
    title: row.title,
    meta: bookmarked ? `${transport} · 저장됨` : `${transport} · ${formatStartDate(trip.startDate)} 출발`,
    bookmarked,
    hasPlan: true,
    updatedAt: row.updated_at.toISOString(),
  }
}

export function toChatMessage(row: ChatMessageRow): ChatMessage {
  let courseIds: string[] | undefined
  if (row.course_ids) {
    try {
      const parsed: unknown = JSON.parse(row.course_ids)
      if (Array.isArray(parsed)) courseIds = parsed.filter((v): v is string => typeof v === 'string')
    } catch {
      /* 손상된 값은 무시 */
    }
  }
  return {
    id: row.id,
    role: row.role,
    text: row.text,
    hint: row.hint ?? undefined,
    confirmation: row.confirmation ?? undefined,
    courseIds,
  }
}

/* ------------------------------------------------------------------
 * trips
 * ------------------------------------------------------------------ */

export async function listTrips(userId: string): Promise<SummaryRow[]> {
  return pool.query<SummaryRow[]>(
    `SELECT id, user_id, title, data, bookmarked, created_at, updated_at
       FROM trips WHERE user_id = ? ORDER BY updated_at DESC, created_at DESC`,
    [userId],
  )
}

/** 소유자 검사를 포함한 단건 조회. 없거나 다른 사용자의 것이면 undefined */
export async function findTrip(userId: string, tripId: string): Promise<TripRow | undefined> {
  const rows = await pool.query<TripRow[]>(
    'SELECT * FROM trips WHERE id = ? AND user_id = ? LIMIT 1',
    [tripId, userId],
  )
  return rows[0]
}

export async function createTrip(userId: string, title: string): Promise<TripRow> {
  const id = randomUUID()
  await pool.query('INSERT INTO trips (id, user_id, title) VALUES (?, ?, ?)', [
    id,
    userId,
    title.slice(0, TITLE_MAX),
  ])
  const row = await findTrip(userId, id)
  if (!row) throw new Error('여행을 만든 직후 찾을 수 없어요.')
  return row
}

/* ------------------------------------------------------------------
 * 코스별 일정 저장본 (course_plans)
 * ------------------------------------------------------------------ */

type CoursePlans = Record<string, ClientTrip>

function parseCoursePlans(json: string | null): CoursePlans {
  if (!json) return {}
  try {
    const parsed: unknown = JSON.parse(json)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as CoursePlans) : {}
  } catch {
    return {}
  }
}

/**
 * 저장본이 새 일정과 같은 여행의 다른 코스인지.
 * 목적지·날짜·인원이 바뀌었거나, 같은 배지의 코스 이름이 바뀌었으면(코스를 다시 추천받음) 버린다.
 */
function isSameTripPlan(saved: ClientTrip, next: ClientTrip): boolean {
  if (
    saved.destination !== next.destination ||
    saved.startDate !== next.startDate ||
    saved.nights !== next.nights ||
    saved.travelerCount !== next.travelerCount
  ) {
    return false
  }
  const savedCourse = saved.courses.find((c) => c.id === saved.courseId)
  const nextCourse = next.courses.find((c) => c.id === saved.courseId)
  return !!savedCourse && !!nextCourse && savedCourse.name === nextCourse.name
}

/**
 * 새 일정을 반영한 저장본 목록.
 * 현재 data 도 후보에 넣으므로, 이 기능 이전에 만든 여행도 지금 보이는 코스가 저장본이 된다.
 */
function mergeCoursePlans(row: TripRow, next: ClientTrip): CoursePlans {
  const current = parseTrip(row.data)
  const candidates: CoursePlans = {
    ...parseCoursePlans(row.course_plans),
    ...(current ? { [current.courseId]: current } : {}),
  }
  const kept: CoursePlans = {}
  for (const [courseId, plan] of Object.entries(candidates)) {
    if (courseId !== next.courseId && isSameTripPlan(plan, next)) kept[courseId] = plan
  }
  kept[next.courseId] = next
  return kept
}

/** 일정 JSON 과 제목을 저장하고 updated_at 을 갱신한다. 이 코스의 저장본도 함께 갱신한다. */
export async function savePlan(row: TripRow, trip: ClientTrip): Promise<void> {
  await pool.query(
    'UPDATE trips SET data = ?, course_plans = ?, title = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
    [JSON.stringify(trip), JSON.stringify(mergeCoursePlans(row, trip)), planTitle(trip), row.id],
  )
}

/**
 * 이미 만들어 둔 코스 일정으로 전환한다 (AI 호출 없음).
 * 저장본이 없으면 null — 호출한 쪽에서 AI 에게 새로 만들어 달라고 해야 한다.
 */
export async function switchToSavedCourse(row: TripRow, courseId: string): Promise<ClientTrip | null> {
  const current = parseTrip(row.data)
  if (!current) return null
  if (current.courseId === courseId) return current

  const saved = parseCoursePlans(row.course_plans)[courseId]
  if (!saved || !isSameTripPlan(saved, current)) return null

  /* 코스 카드 목록은 현재 것을 쓴다 (저장 후 문구만 다듬어졌을 수 있다) */
  const next: ClientTrip = { ...saved, id: row.id, courses: current.courses, courseId }
  await savePlan(row, next)
  return next
}

export async function touchTrip(tripId: string): Promise<void> {
  await pool.query('UPDATE trips SET updated_at = CURRENT_TIMESTAMP WHERE id = ?', [tripId])
}

export async function setBookmarked(tripId: string, bookmarked: boolean): Promise<void> {
  await pool.query('UPDATE trips SET bookmarked = ? WHERE id = ?', [bookmarked ? 1 : 0, tripId])
}

export async function deleteTrip(tripId: string): Promise<void> {
  await pool.query('DELETE FROM trips WHERE id = ?', [tripId])
}

export const tripDataOf = (row: TripRow): ClientTrip | null => parseTrip(row.data)

/* ------------------------------------------------------------------
 * chat_messages
 * ------------------------------------------------------------------ */

export async function listMessages(tripId: string): Promise<ChatMessageRow[]> {
  return pool.query<ChatMessageRow[]>(
    'SELECT * FROM chat_messages WHERE trip_id = ? ORDER BY seq ASC',
    [tripId],
  )
}

/** 모델에 넘길 최근 대화 (오래된 것부터 정렬해 돌려준다) */
export async function recentMessages(tripId: string, limit = HISTORY_LIMIT): Promise<ChatMessageRow[]> {
  const rows = await pool.query<ChatMessageRow[]>(
    'SELECT * FROM chat_messages WHERE trip_id = ? ORDER BY seq DESC LIMIT ?',
    [tripId, limit],
  )
  return rows.reverse()
}

export async function insertMessage(
  tripId: string,
  message: Omit<ChatMessage, 'id'>,
): Promise<ChatMessage> {
  const id = randomUUID()
  await pool.query(
    'INSERT INTO chat_messages (id, trip_id, role, text, hint, confirmation, course_ids) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [
      id,
      tripId,
      message.role,
      message.text,
      message.hint ?? null,
      message.confirmation ?? null,
      message.courseIds ? JSON.stringify(message.courseIds) : null,
    ],
  )
  return { id, ...message }
}
