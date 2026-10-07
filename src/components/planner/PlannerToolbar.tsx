import { SegmentedControl } from '@/components/ui'
import { useTrip, type PlannerView } from '@/context/TripContext'
import './PlannerToolbar.css'

const VIEW_OPTIONS: { value: PlannerView; label: string }[] = [
  { value: 'timeline', label: '타임라인' },
  { value: 'map', label: '지도' },
  { value: 'route', label: '동선' },
]

/** 본문 상단 툴바 — 뷰 전환 */
export function PlannerToolbar() {
  const { view, setView } = useTrip()

  return (
    <div className="toolbar">
      <SegmentedControl
        size="sm"
        ariaLabel="보기 방식"
        options={VIEW_OPTIONS}
        value={view}
        onChange={setView}
      />
    </div>
  )
}
