import { formatDuration } from '@/lib/format'
import type { DayPlan } from '@/types'
import './RouteSummary.css'

const legDuration = (day: DayPlan) =>
  day.route.reduce((sum, leg) => sum + leg.durationMin, 0)

const transportChain = (day: DayPlan) =>
  [...new Set(day.route.map((leg) => leg.transport))].join(' + ')

const placeChain = (day: DayPlan) => {
  const names = day.route.flatMap((leg, i) => (i === 0 ? [leg.from, leg.to] : [leg.to]))
  return names.join(' → ')
}

/** 전체 동선 요약 — Day 별 카드 목록 */
export function RouteOverview({
  days,
  onSelectDay,
}: {
  days: DayPlan[]
  onSelectDay: (day: number) => void
}) {
  return (
    <ul className="route-list">
      {days.map((day) => (
        <li key={day.day}>
          <button
            type="button"
            className="route-day"
            onClick={() => onSelectDay(day.day)}
          >
            <span className="route-day__head">
              <span className="route-day__badge">Day {day.day}</span>
              <span className="route-day__arrow" aria-hidden="true">
                ›
              </span>
            </span>
            <span className="route-day__places">{placeChain(day)}</span>
            <span className="route-day__meta">
              {formatDuration(legDuration(day))} · {transportChain(day)}
            </span>
          </button>
        </li>
      ))}
    </ul>
  )
}

/** 특정 Day 의 이동 요약 — 구간별 목록 */
export function DayRouteList({ day }: { day: DayPlan }) {
  return (
    <ul className="route-legs">
      {day.route.map((leg) => (
        <li className="route-leg" key={leg.id}>
          <span className="route-leg__time">{leg.time}</span>
          <span className="route-leg__body">
            <span className="route-leg__path">
              {leg.from} → {leg.to}
            </span>
            <span className="route-leg__meta">
              {leg.transport} · {formatDuration(leg.durationMin)}
            </span>
          </span>
        </li>
      ))}
    </ul>
  )
}

export { legDuration, transportChain, placeChain }
