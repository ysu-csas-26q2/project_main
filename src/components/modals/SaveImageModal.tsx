import { useState } from 'react'
import { Button, Modal, SegmentedControl, TextField } from '@/components/ui'
import { MapCanvas } from '@/components/map/MapCanvas'
import { useActiveTrip } from '@/context/TripContext'
import { useToast } from '@/context/ToastContext'
import { sanitizeFileName } from '@/lib/format'
import { placesForFilter } from '@/lib/route'
import type { ImageFormat, SaveScope } from '@/types'
import './SaveImageModal.css'

export interface SaveImageModalProps {
  open: boolean
  onClose: () => void
}

const SCOPE_OPTIONS: { value: SaveScope; label: string }[] = [
  { value: 'all', label: '전체 일정' },
  { value: 'current-day', label: '현재 Day' },
]

const FORMAT_OPTIONS: { value: ImageFormat; label: string }[] = [
  { value: 'PNG', label: 'PNG' },
  { value: 'JPG', label: 'JPG' },
]

/** 여행 일정을 이미지로 저장 */
export function SaveImageModal({ open, onClose }: SaveImageModalProps) {
  const { trip, selectedDay } = useActiveTrip()
  const { showToast } = useToast()
  const course = trip.courses.find((c) => c.id === trip.courseId) ?? trip.courses[0]

  const [fileName, setFileName] = useState(() => `${trip.destination}여행_전체일정`)
  const [scope, setScope] = useState<SaveScope>('all')
  const [format, setFormat] = useState<ImageFormat>('PNG')

  const cleanName = sanitizeFileName(fileName)
  const previewPlaces = placesForFilter(trip, scope === 'all' ? 'all' : selectedDay)

  const save = () => {
    if (!cleanName) {
      showToast('파일 이름을 입력해 주세요.', 'danger')
      return
    }
    // 실제 구현에서는 여기서 캔버스 렌더링 후 다운로드한다.
    showToast(`${cleanName}.${format.toLowerCase()} 로 저장했어요.`, 'success')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="여행 일정을 이미지로 저장"
      description="저장 범위와 형식을 고르면 일정 카드를 이미지로 만들어 드려요."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            취소
          </Button>
          <Button onClick={save}>저장</Button>
        </>
      }
    >
      <div className="save-preview">
        <div className="save-preview__map">
          <MapCanvas
            compact
            controls={false}
            regionLabel={trip.destination}
            places={previewPlaces.length > 0 ? previewPlaces : trip.places}
          />
        </div>
        <div className="save-preview__text">
          {course && (
            <span className="save-preview__badge">
              {course.badge} · {course.name}
            </span>
          )}
          <strong className="save-preview__title">{trip.title}</strong>
          <span className="save-preview__dates">
            {trip.startDate} ~ {trip.endDate} · {trip.nights}박 {trip.nights + 1}일
          </span>
          <span className="save-preview__scope">
            {scope === 'all' ? '전체 일정' : `Day ${selectedDay}`} · {format}
          </span>
        </div>
      </div>

      <TextField
        label="파일 이름"
        value={fileName}
        onChange={(e) => setFileName(e.target.value)}
        hint={cleanName ? `${cleanName}.${format.toLowerCase()}` : undefined}
      />

      <div className="save-options">
        <div className="save-options__item">
          <span className="save-options__label">저장 범위</span>
          <SegmentedControl
            stretch
            ariaLabel="저장 범위"
            options={SCOPE_OPTIONS}
            value={scope}
            onChange={setScope}
          />
        </div>
        <div className="save-options__item">
          <span className="save-options__label">파일 형식</span>
          <SegmentedControl
            stretch
            ariaLabel="파일 형식"
            options={FORMAT_OPTIONS}
            value={format}
            onChange={setFormat}
          />
        </div>
      </div>
    </Modal>
  )
}
