import { useState } from 'react'
import { Button, ChipGroup, SettingRow, TextField } from '@/components/ui'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { useSettingsDraft } from '@/hooks/useSettingsDraft'
import type { TransportMode } from '@/types'

const TRANSPORT_OPTIONS: { value: TransportMode; label: string }[] = [
  { value: 'KTX', label: 'KTX' },
  { value: '고속버스', label: '고속버스' },
  { value: '지하철', label: '지하철' },
  { value: '항공', label: '항공' },
]

/** 설정 · 기본 출발지 및 교통 */
export function DeparturePage() {
  const { draft, update, dirty, save, cancel } = useSettingsDraft('departure')
  const [editingOrigin, setEditingOrigin] = useState(false)

  return (
    <SettingsPanel
      eyebrow="설정 · 기본 출발지 및 교통"
      title="기본 출발지 및 교통"
      description="자주 출발하는 곳과 선호 교통을 저장하면 여행 계획을 더 빠르게 시작할 수 있어요."
      actions={{
        dirty,
        onSave: () => {
          save()
          setEditingOrigin(false)
        },
        onCancel: () => {
          cancel()
          setEditingOrigin(false)
        },
      }}
    >
      <div className="panel-card">
        <SettingRow
          label="기본 출발지"
          description="여행 일정의 출발 기준이 되는 장소예요."
          control={
            editingOrigin ? (
              <Button size="sm" variant="secondary" onClick={() => setEditingOrigin(false)}>
                완료
              </Button>
            ) : (
              <>
                <span className="setting-value">{draft.origin}</span>
                <Button size="sm" variant="outline" onClick={() => setEditingOrigin(true)}>
                  변경
                </Button>
              </>
            )
          }
        />

        {editingOrigin && (
          <SettingRow
            stacked
            label="출발지 입력"
            description="도시와 역·터미널 이름을 함께 적어 주세요."
            control={
              <TextField
                autoFocus
                placeholder="예: 서울 · 강남역"
                value={draft.origin}
                onChange={(e) => update({ origin: e.target.value })}
              />
            }
          />
        )}

        <SettingRow
          stacked
          label="선호 교통 (복수 선택)"
          description="선택한 교통수단을 우선해서 코스를 구성해요."
          control={
            <ChipGroup
              ariaLabel="선호 교통"
              options={TRANSPORT_OPTIONS}
              value={draft.preferredTransport}
              onChange={(value) => update({ preferredTransport: value })}
            />
          }
        />
      </div>
    </SettingsPanel>
  )
}
