import { Card } from '@/components/ui'
import { DayRouteList, legDuration, transportChain } from '@/components/map/RouteSummary'
import { TripHeader } from './TripHeader'
import { useActiveTrip } from '@/context/TripContext'
import { formatDuration } from '@/lib/format'
import './RouteView.css'

/** 동선 뷰 — 일자별 이동 구간을 표 형태로 모아 본다 */
export function RouteView() {
  const { trip, setDayFilter, setSelectedDay, setView } = useActiveTrip()
  const course = trip.courses.find((c) => c.id === trip.courseId) ?? trip.courses[0]

  const openOnMap = (day: number) => {
    setDayFilter(day)
    setSelectedDay(day)
    setView('map')
  }

  return (
    <div className="route-view">
      <TripHeader
        trip={trip}
        course={course}
        subline={`총 이동 ${formatDuration(trip.totalMoveMinutes)} · ${trip.totalDistanceKm}km · 주요 ${trip.places.length}곳`}
      />

      <div className="route-view__grid">
        {trip.days.map((day) => (
          <Card
            key={day.day}
            title={`Day ${day.day} · ${day.date}`}
            aside={
              <button
                type="button"
                className="route-view__map-link"
                onClick={() => openOnMap(day.day)}
              >
                지도에서 보기 ›
              </button>
            }
          >
            <p className="route-view__summary">
              {formatDuration(legDuration(day))} · {day.distanceKm}km · {transportChain(day)}
            </p>
            <DayRouteList day={day} />
          </Card>
        ))}
      </div>
    </div>
  )
}
