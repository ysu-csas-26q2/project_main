import { Card } from '@/components/ui'
import { TripMap } from '@/components/map/TripMap'
import { BudgetCard } from './BudgetCard'
import { ChecklistCard } from './ChecklistCard'
import { CourseCards } from './CourseCards'
import { DayTabs } from './DayTabs'
import { Timeline } from './Timeline'
import { TrainCard } from './TrainCard'
import { TripHeader } from './TripHeader'
import { useActiveTrip, type PlannerView } from '@/context/TripContext'
import './TimelineView.css'

/** 타임라인 뷰 — 일정 상세 + 우측 요약 레일 */
export function TimelineView() {
  const { trip, selectedDay, setSelectedDay, selectCourse, setView } = useActiveTrip()
  const course = trip.courses.find((c) => c.id === trip.courseId) ?? trip.courses[0]
  const day = trip.days.find((d) => d.day === selectedDay) ?? trip.days[0]

  const goToMap = (view: PlannerView) => setView(view)

  return (
    <div className="timeline-view">
      <div className="timeline-view__main">
        <TripHeader trip={trip} course={course} />

        <CourseCards
          courses={trip.courses}
          selectedId={trip.courseId}
          onSelect={selectCourse}
        />

        <TrainCard train={trip.train} />

        <div className="timeline-view__days">
          <DayTabs
            totalDays={trip.days.length}
            selectedDay={selectedDay}
            onSelect={setSelectedDay}
          />
          <span className="timeline-view__date">{day.date}</span>
        </div>

        <Card>
          <Timeline day={day} />
        </Card>
      </div>

      <aside className="timeline-view__rail">
        <ChecklistCard items={trip.checklist} />
        <BudgetCard lines={trip.budget} travelerCount={trip.travelerCount} />

        <Card
          title={
            <>
              <span aria-hidden="true">🗺</span> 동선 지도 · {trip.destination}
            </>
          }
          aside={
            <button
              type="button"
              className="timeline-view__map-link"
              onClick={() => goToMap('map')}
            >
              크게 보기 ›
            </button>
          }
        >
          {/* 실제 지도 안에는 링크가 들어가므로 <button> 으로 감싸지 않고 투명 버튼을 위에 덮는다 */}
          <div className="timeline-view__map-preview">
            <TripMap
              compact
              controls={false}
              regionLabel={trip.destination}
              places={trip.places}
            />
            <button
              type="button"
              className="timeline-view__map-button"
              onClick={() => goToMap('map')}
              aria-label="동선 지도 크게 보기"
            />
          </div>
        </Card>
      </aside>
    </div>
  )
}
