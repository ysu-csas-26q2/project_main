import { randomUUID } from 'node:crypto'
import type { AiTrip } from './schema.js'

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
  places: {
    id: string
    order: number
    name: string
    x: number
    y: number
    day: number
    legIcon?: string
  }[]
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
    activities: d.activities.map((a, i) => ({
      id: `d${d.day}-a${i + 1}`,
      time: a.time,
      kind: a.kind,
      label: a.label,
      title: a.title,
      description: a.description ?? undefined,
      transport: a.transport ?? undefined,
      durationMin: a.durationMin ?? undefined,
    })),
    route: d.route.map((r, i) => ({
      id: `d${d.day}-r${i + 1}`,
      time: r.time,
      from: r.from,
      to: r.to,
      transport: r.transport,
      durationMin: Math.round(r.durationMin),
    })),
  }))

  const places = [...ai.places]
    .sort((a, b) => a.order - b.order)
    .map((p, i) => ({
      id: `p${i + 1}`,
      order: i + 1,
      name: p.name,
      x: clamp(p.x, 4, 96),
      y: clamp(p.y, 4, 96),
      day: p.day,
      legIcon: p.legIcon ?? undefined,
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
        kind: a.kind as AiTrip['days'][number]['activities'][number]['kind'],
        label: a.label,
        title: a.title,
        description: a.description ?? null,
        transport: (a.transport ?? null) as AiTrip['days'][number]['activities'][number]['transport'],
        durationMin: a.durationMin ?? null,
      })),
      route: d.route.map((r) => ({
        time: r.time,
        from: r.from,
        to: r.to,
        transport: r.transport as AiTrip['days'][number]['route'][number]['transport'],
        durationMin: r.durationMin,
      })),
    })),
    places: trip.places.map((p) => ({
      order: p.order,
      name: p.name,
      x: p.x,
      y: p.y,
      day: p.day,
      legIcon: p.legIcon ?? null,
    })),
    budget: trip.budget.map(({ icon, label, amount }) => ({ icon, label, amount })),
    checklist: trip.checklist.map(({ icon, category, text }) => ({ icon, category, text })),
    train: trip.train,
    totalDistanceKm: trip.totalDistanceKm,
    totalMoveMinutes: trip.totalMoveMinutes,
  }
}
