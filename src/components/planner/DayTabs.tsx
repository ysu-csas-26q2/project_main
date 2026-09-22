import './DayTabs.css'

export interface DayTabsProps {
  /** 실제 일정이 있는 날 수 */
  totalDays: number
  selectedDay: number
  onSelect: (day: number) => void
  /** 탭을 몇 칸까지 보여줄지 (일정이 없는 날은 비활성) */
  slots?: number
}

/** DAY 1 ~ DAY N 탭. 일정이 없는 날은 비활성 상태로 노출한다. */
export function DayTabs({
  totalDays,
  selectedDay,
  onSelect,
  slots = 7,
}: DayTabsProps) {
  return (
    <div className="day-tabs" role="tablist" aria-label="일자 선택">
      {Array.from({ length: slots }, (_, i) => i + 1).map((day) => {
        const available = day <= totalDays
        return (
          <button
            key={day}
            type="button"
            role="tab"
            aria-selected={day === selectedDay}
            disabled={!available}
            className={`day-tab ${day === selectedDay ? 'is-active' : ''}`}
            onClick={() => onSelect(day)}
            title={available ? undefined : '이 여행에는 없는 일자예요.'}
          >
            DAY {day}
          </button>
        )
      })}
    </div>
  )
}
