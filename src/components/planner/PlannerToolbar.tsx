import { SegmentedControl } from '@/components/ui'
import { useTrip, type PlannerView } from '@/context/TripContext'
import './PlannerToolbar.css'

const VIEW_OPTIONS: { value: PlannerView; label: string }[] = [
  { value: 'timeline', label: '타임라인' },
  { value: 'map', label: '지도' },
  { value: 'route', label: '동선' },
]

export interface PlannerToolbarProps {
  onSaveImage: () => void
  onShare: () => void
}

/** 본문 상단 툴바 — 뷰 전환 + 저장/공유 */
export function PlannerToolbar({ onSaveImage, onShare }: PlannerToolbarProps) {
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

      <div className="toolbar__actions">
        <button type="button" className="toolbar__btn" onClick={onSaveImage}>
          <span aria-hidden="true">↓</span> 이미지로 저장
        </button>
        <button type="button" className="toolbar__btn toolbar__btn--primary" onClick={onShare}>
          <span aria-hidden="true">↗</span> 공유하기
        </button>
      </div>
    </div>
  )
}
