import type { MapPlace, Trip } from '@/types'

/**
 * 특정 Day 의 동선에 등장하는 장소를 "이동 순서대로" 뽑아낸다.
 * 같은 장소가 여러 날에 걸쳐 나오므로, 좌표는 trip.places 에서 이름으로 찾고
 * 순번(order)은 그 날의 방문 순서로 다시 매긴다.
 */
export function placesForDay(trip: Trip, day: number): MapPlace[] {
  const plan = trip.days.find((d) => d.day === day)
  if (!plan) return []

  const names = plan.route.flatMap((leg, index) =>
    index === 0 ? [leg.from, leg.to] : [leg.to],
  )

  return names.flatMap<MapPlace>((name, index) => {
    const place = trip.places.find((p) => p.name === name)
    if (!place) return []
    const isLast = index === names.length - 1
    return [
      {
        ...place,
        id: `${place.id}-d${day}`,
        order: index + 1,
        day,
        /* 마지막 장소에는 다음 이동이 없으므로 아이콘을 지운다 */
        ...(isLast ? { legIcon: undefined } : {}),
      },
    ]
  })
}

/** 지도에 그릴 장소 목록 — 'all' 이면 전체 동선 */
export function placesForFilter(trip: Trip, filter: 'all' | number): MapPlace[] {
  return filter === 'all' ? trip.places : placesForDay(trip, filter)
}
