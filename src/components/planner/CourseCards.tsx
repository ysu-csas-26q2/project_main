import { formatWon } from '@/lib/format'
import type { CourseOption } from '@/types'
import './CourseCards.css'

export interface CourseCardsProps {
  courses: CourseOption[]
  selectedId: string
  onSelect: (courseId: string) => void
  /** 채팅 말풍선 안에 들어갈 때의 축약형 */
  compact?: boolean
}

/** 코스 후보 카드 (개수는 설정 · 추천 코스 수를 따른다: 1 / 3 / 5개) */
export function CourseCards({
  courses,
  selectedId,
  onSelect,
  compact = false,
}: CourseCardsProps) {
  return (
    <div className={`courses ${compact ? 'courses--compact' : ''}`} role="radiogroup" aria-label="추천 코스">
      {courses.map((course) => {
        const selected = course.id === selectedId
        return (
          <button
            key={course.id}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`course ${selected ? 'is-selected' : ''}`}
            onClick={() => onSelect(course.id)}
          >
            <span className="course__top">
              <span className="course__badge">{course.badge}</span>
              <span className="course__name">{course.name}</span>
              {selected && <span className="course__check">선택됨</span>}
            </span>

            {!compact && (
              <>
                <span className="course__highlights">
                  {course.highlights.join(' · ')}
                </span>
                <span className="course__price">{formatWon(course.pricePerPerson)}</span>
              </>
            )}
          </button>
        )
      })}
    </div>
  )
}
