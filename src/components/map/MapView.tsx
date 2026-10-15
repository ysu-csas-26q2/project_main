import { useMemo, useState } from 'react'
import { Card, SegmentedControl } from '@/components/ui'
import { TripHeader } from '@/components/planner/TripHeader'
import { TripMap } from './TripMap'
import { DayRouteList, RouteOverview, legDuration } from './RouteSummary'
import { useActiveTrip, type DayFilter } from '@/context/TripContext'
import { formatDuration } from '@/lib/format'
import { placesForFilter } from '@/lib/route'
import './MapView.css'

/** 지도 뷰 — 전체/Day 별 동선을 지도와 요약으로 보여준다 */
export function MapView() {
  const { trip, dayFilter, setDayFilter, setSelectedDay } = useActiveTrip()
  const course = trip.courses.find((c) => c.id === trip.courseId) ?? trip.courses[0]
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null)

  const dayOptions = useMemo(
    () => [
      { value: 'all' as DayFilter, label: '전체' },
      ...trip.days.map((d) => ({ value: d.day as DayFilter, label: `Day ${d.day}` })),
    ],
    [trip.days],
  )

  const activeDay =
    dayFilter === 'all' ? null : (trip.days.find((d) => d.day === dayFilter) ?? null)

  const places = useMemo(() => placesForFilter(trip, dayFilter), [trip, dayFilter])

  /* Day 필터 기준 헤더 수치 */
  const headline =
    activeDay === null
      ? `${trip.destination} 전체 동선 지도`
      : `${trip.destination} Day ${activeDay.day} 동선 지도`

  const headlineMeta =
    activeDay === null
      ? `총 이동 ${formatDuration(trip.totalMoveMinutes)} · ${trip.totalDistanceKm}km · ${trip.days.length}일`
      : `Day ${activeDay.day} · 총 이동 ${formatDuration(legDuration(activeDay))} · ${activeDay.distanceKm}km · ${places.length}개 장소`

  const selectDay = (day: number) => {
    setDayFilter(day)
    setSelectedDay(day)
  }

  return (
    <div className="map-view">
      <div className="map-view__main">
        <TripHeader trip={trip} course={course} />

        <div className="map-view__bar">
          <div className="map-view__headline">
            <h2 className="map-view__title">{headline}</h2>
            <p className="map-view__meta">{headlineMeta}</p>
          </div>
          <SegmentedControl
            size="sm"
            ariaLabel="일자별 동선"
            options={dayOptions}
            value={dayFilter}
            onChange={(value) => {
              setDayFilter(value)
              if (value !== 'all') setSelectedDay(value as number)
            }}
          />
        </div>

        <div className="map-view__canvas">
          <TripMap
            regionLabel={trip.destination}
            places={places}
            selectedPlaceId={selectedPlaceId}
            onSelectPlace={(id) =>
              setSelectedPlaceId((prev) => (prev === id ? null : id))
            }
          />
        </div>

        <p className="map-view__hint">
          <span aria-hidden="true">💡</span> Day 탭을 선택하면 해당 날짜의 이동만 크게 볼
          수 있어요. 지도의 선은 방문 순서를 잇는 직선이며 실제 도로 경로는 아니에요.
        </p>
      </div>

      <aside className="map-view__rail">
        {activeDay === null ? (
          <Card
            title="전체 일정 요약"
            aside={`${trip.days.length}일 · 주요 ${trip.places.length}곳 · 총 ${trip.totalDistanceKm}km`}
          >
            <RouteOverview days={trip.days} onSelectDay={selectDay} />
          </Card>
        ) : (
          <Card
            title={`Day ${activeDay.day} 이동 요약`}
            aside={`${places.length}개 장소 · ${activeDay.distanceKm}km · ${formatDuration(legDuration(activeDay))}`}
          >
            <DayRouteList day={activeDay} />
          </Card>
        )}
      </aside>
    </div>
  )
}
