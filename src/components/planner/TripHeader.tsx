import { Badge } from '@/components/ui'
import type { CourseOption, Trip } from '@/types'
import './TripHeader.css'

export interface TripHeaderProps {
  trip: Trip
  course: CourseOption
  /** 헤더 아래 보조 줄 (지도 뷰에서 이동 요약을 넣는다) */
  subline?: string
}

/** 코스 배지 + 기간 + 여행 제목 */
export function TripHeader({ trip, course, subline }: TripHeaderProps) {
  return (
    <header className="trip-header">
      <div className="trip-header__meta">
        <Badge tone="brand">
          <strong>{course.badge}</strong> {course.name}
        </Badge>
        <span className="trip-header__dates">
          {trip.startDate} ~ {trip.endDate}
        </span>
        <span className="trip-header__dot" aria-hidden="true">
          ·
        </span>
        <span className="trip-header__nights">
          {trip.nights}박 {trip.nights + 1}일
        </span>
      </div>

      <h1 className="trip-header__title">{trip.title}</h1>
      {subline && <p className="trip-header__subline">{subline}</p>}
    </header>
  )
}
