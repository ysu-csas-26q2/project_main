import { formatDuration } from '@/lib/format'
import type { ActivityKind, DayPlan } from '@/types'
import './Timeline.css'

const KIND_ICON: Record<ActivityKind, string> = {
  move: '🚇',
  arrive: '📍',
  lunch: '🍽',
  dinner: '🌙',
  walk: '🚶',
  stay: '🏨',
  activity: '🎫',
}

export interface TimelineProps {
  day: DayPlan
}

/** 하루 일정 타임라인 */
export function Timeline({ day }: TimelineProps) {
  return (
    <ol className="timeline">
      {day.activities.map((activity) => (
        <li className="timeline__item" key={activity.id}>
          <div className="timeline__time">{activity.time}</div>

          <div className="timeline__rail" aria-hidden="true">
            <span className={`timeline__dot timeline__dot--${activity.kind}`}>
              {KIND_ICON[activity.kind]}
            </span>
          </div>

          <div className="timeline__content">
            <div className="timeline__label">
              {activity.label}
              {activity.durationMin ? (
                <span className="timeline__duration">
                  {formatDuration(activity.durationMin)}
                </span>
              ) : null}
            </div>
            <p className="timeline__title">{activity.title}</p>
            {activity.description && (
              <p className="timeline__desc">{activity.description}</p>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}
