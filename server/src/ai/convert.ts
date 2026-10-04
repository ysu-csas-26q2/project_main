import { randomUUID } from 'node:crypto'
import { ACTIVITY_KINDS, TRANSPORT_MODES, type AiTrip } from './schema.js'

/** 프론트 `MapPlace` 와 동일 */
export interface ClientPlace {
  id: string
  order: number
  name: string
  x: number
  y: number
  /** 실제 좌표. AI 추정값을 geocode.ts 가 보정한다. 없으면 undefined */
  lat?: number
  lng?: number
  address?: string
  day: number
  legIcon?: string
}

/**
 * 프론트 `src/types/index.ts` 의 Trip 과 동일한 형태.
 * (서버/프론트 공유 패키지가 없어 필요한 부분만 여기서 다시 선언한다.)
 */
export interface ClientTrip {
  id: string
  destination: string
  title: string
  courseId: string
  courses: {
    id: string
    badge: string
    name: string
    highlights: string[]
    pricePerPerson: number
    tagline: string
  }[]
  startDate: string
  endDate: string
  nights: number
  days: {
    day: number
    date: string
    activities: {
      id: string
      time: string
      kind: string
      label: string
      title: string
      description?: string
      transport?: string
      durationMin?: number
    }[]
    route: {
      id: string
      time: string
      from: string
      to: string
      transport: string
      durationMin: number
    }[]
    distanceKm: number
  }[]
  places: ClientPlace[]
  budget: { id: string; icon: string; label: string; amount: number }[]
  travelerCount: number
  checklist: { id: string; icon: string; category: string; text: string }[]
  train: AiTrip['train']
  totalDistanceKm: number
  totalMoveMinutes: number
}

const courseIdOf = (badge: string) => `course-${badge.trim().toLowerCase()}`

const clamp = (value: number, min: number, max: number) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : (min + max) / 2

/** 스키마가 enum 을 강제하지 않으므로 서버에서 정규화한다 */
const TRANSPORT_SET = new Set<string>(TRANSPORT_MODES)
const KIND_SET = new Set<string>(ACTIVITY_KINDS)

/** '' / 공백 → undefined */
const optionalText = (value: string | null | undefined) => {
  const t = value?.trim()
  return t ? t : undefined
}

/** 0 이하·NaN → undefined */
const optionalMinutes = (value: number | null | undefined) =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? Math.round(value) : undefined

/**
 * 대한민국 영토 안에 들어오는 좌표만 믿는다 (모델이 0 이나 엉뚱한 값을 내는 경우 제외).
 * 위도 33~39, 경도 124~132 — 제주·울릉도·독도 포함.
 */
export function isKoreaCoord(lat: unknown, lng: unknown): lat is number {
  return (
    typeof lat === 'number' &&
    typeof lng === 'number' &&
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= 33 &&
    lat <= 39 &&
    lng >= 124 &&
    lng <= 132
  )
}

const optionalCoord = (lat: number | null | undefined, lng: number | null | undefined) =>
  isKoreaCoord(lat, lng) ? { lat: Number(lat.toFixed(6)), lng: Number((lng as number).toFixed(6)) } : {}

/** 목록에 없는 이동 수단은 가장 가까운 것으로 보정 */
function normalizeTransport(value: string | null | undefined): string | undefined {
  const t = value?.trim()
  if (!t) return undefined
  if (TRANSPORT_SET.has(t)) return t
  const lower = t.toLowerCase()
  if (/ktx|srt|고속열차/.test(lower)) return 'KTX'
  if (/itx|새마을|무궁화|열차|train/.test(lower)) return '기차'
  if (/고속|시외/.test(lower)) return '고속버스'
  if (/지하철|전철|metro|subway/.test(lower)) return '지하철'
  if (/버스|bus/.test(lower)) return '버스'
  if (/항공|비행|flight|air/.test(lower)) return '항공'
  if (/택시|taxi|렌트|렌터|자동차|자가용|car/.test(lower)) return '택시'
  if (/도보|걷|walk/.test(lower)) return '도보'
  return '버스'
}

function normalizeKind(value: string, transport: string | undefined): string {
  const k = value.trim().toLowerCase()
  if (KIND_SET.has(k)) return k
  if (transport) return 'move'
  if (/lunch|점심/.test(k)) return 'lunch'
  if (/dinner|저녁/.test(k)) return 'dinner'
  if (/walk|산책/.test(k)) return 'walk'
  if (/stay|숙소|체크인/.test(k)) return 'stay'
  if (/arriv|도착/.test(k)) return 'arrive'
  return 'activity'
}

/** 모델 출력(AiTrip) → 프론트가 그대로 쓰는 Trip. 각종 id 를 부여하고 null 을 undefined 로 바꾼다. */
export function toClientTrip(ai: AiTrip, previousId?: string): ClientTrip {
  const courses = ai.courses.map((c) => ({
    id: courseIdOf(c.badge),
    badge: c.badge.trim().toUpperCase(),
    name: c.name,
    highlights: c.highlights,
    pricePerPerson: Math.round(c.pricePerPerson),
    tagline: c.tagline,
  }))

  const selected =
    courses.find((c) => c.badge === ai.selectedCourseBadge.trim().toUpperCase()) ?? courses[0]

  const days = ai.days.map((d) => ({
    day: d.day,
    date: d.date,
    distanceKm: Math.round(d.distanceKm * 10) / 10,
    activities: d.activities.map((a, i) => {
      const transport = normalizeTransport(a.transport)
      return {
        id: `d${d.day}-a${i + 1}`,
        time: a.time,
        kind: normalizeKind(a.kind, transport),
        label: a.label,
        title: a.title,
        description: optionalText(a.description),
        transport,
        durationMin: optionalMinutes(a.durationMin),
      }
    }),
    route: d.route.map((r, i) => ({
      id: `d${d.day}-r${i + 1}`,
      time: r.time,
      from: r.from,
      to: r.to,
      transport: normalizeTransport(r.transport) ?? '버스',
      durationMin: optionalMinutes(r.durationMin) ?? 0,
    })),
  }))

  const places = [...ai.places]
    .sort((a, b) => a.order - b.order)
    .map<ClientPlace>((p, i) => ({
      id: `p${i + 1}`,
      order: i + 1,
      name: p.name.trim(),
      x: clamp(p.x, 4, 96),
      y: clamp(p.y, 4, 96),
      ...optionalCoord(p.lat, p.lng),
      day: p.day,
      legIcon: optionalText(p.legIcon),
    }))

  /* 합계는 모델이 계산한 값을 믿지 않고 서버에서 다시 계산한다. */
  const totalDistanceKm = Math.round(days.reduce((sum, d) => sum + d.distanceKm, 0) * 10) / 10
  const totalMoveMinutes = days.reduce(
    (sum, d) => sum + d.route.reduce((s, r) => s + r.durationMin, 0),
    0,
  )

  return {
    id: previousId ?? randomUUID(),
    destination: ai.destination,
    title: selected?.tagline ?? ai.title,
    courseId: selected?.id ?? '',
    courses,
    startDate: ai.startDate,
    endDate: ai.endDate,
    nights: ai.nights,
    days,
    places,
    budget: ai.budget.map((b, i) => ({ id: `b${i + 1}`, ...b, amount: Math.round(b.amount) })),
    travelerCount: ai.travelerCount,
    checklist: ai.checklist.map((c, i) => ({ id: `c${i + 1}`, ...c })),
    train: ai.train,
    totalDistanceKm,
    totalMoveMinutes,
  }
}

/** 프론트 Trip → 모델에 컨텍스트로 넘길 형태 (id 제거, courseId → badge). */
export function toAiTrip(trip: ClientTrip): AiTrip {
  const selected = trip.courses.find((c) => c.id === trip.courseId)
  return {
    destination: trip.destination,
    title: trip.title,
    selectedCourseBadge: selected?.badge ?? trip.courses[0]?.badge ?? 'A',
    courses: trip.courses.map(({ badge, name, tagline, highlights, pricePerPerson }) => ({
      badge,
      name,
      tagline,
      highlights,
      pricePerPerson,
    })),
    startDate: trip.startDate,
    endDate: trip.endDate,
    nights: trip.nights,
    travelerCount: trip.travelerCount,
    days: trip.days.map((d) => ({
      day: d.day,
      date: d.date,
      distanceKm: d.distanceKm,
      activities: d.activities.map((a) => ({
        time: a.time,
        kind: a.kind,
        label: a.label,
        title: a.title,
        description: a.description ?? '',
        transport: a.transport ?? '',
        durationMin: a.durationMin ?? 0,
      })),
      route: d.route.map((r) => ({
        time: r.time,
        from: r.from,
        to: r.to,
        transport: r.transport,
        durationMin: r.durationMin,
      })),
    })),
    places: trip.places.map((p) => ({
      order: p.order,
      name: p.name,
      x: p.x,
      y: p.y,
      lat: p.lat ?? 0,
      lng: p.lng ?? 0,
      day: p.day,
      legIcon: p.legIcon ?? '',
    })),
    budget: trip.budget.map(({ icon, label, amount }) => ({ icon, label, amount })),
    checklist: trip.checklist.map(({ icon, category, text }) => ({ icon, category, text })),
    train: trip.train,
    totalDistanceKm: trip.totalDistanceKm,
    totalMoveMinutes: trip.totalMoveMinutes,
  }
}
