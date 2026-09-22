import { Button, SegmentedControl, SettingRow } from '@/components/ui'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { useSettingsDraft } from '@/hooks/useSettingsDraft'
import { useToast } from '@/context/ToastContext'
import { LOCATION_LABEL, RETENTION_LABEL } from '@/lib/settingsLabels'
import type { HistoryRetention, LocationPermission } from '@/types'

const LOCATION_OPTIONS = (
  ['while-using', 'ask', 'deny'] as LocationPermission[]
).map((value) => ({ value, label: LOCATION_LABEL[value] }))

const RETENTION_OPTIONS = (['30d', '90d', 'forever'] as HistoryRetention[]).map(
  (value) => ({ value, label: RETENTION_LABEL[value] }),
)

/** 설정 · 개인정보 및 데이터 */
export function PrivacyPage() {
  const { draft, update, dirty, save, cancel } = useSettingsDraft('privacy')
  const { showToast } = useToast()

  return (
    <SettingsPanel
      eyebrow="설정 · 개인정보 및 데이터"
      title="개인정보 및 데이터"
      description="위치와 검색 기록의 저장 범위를 직접 관리할 수 있어요."
      actions={{ dirty, onSave: save, onCancel: cancel }}
    >
      <div className="panel-card">
        <SettingRow
          stacked
          label="위치 권한"
          description="현재 위치를 기준으로 근처 장소를 추천할 때 사용해요."
          control={
            <SegmentedControl
              stretch
              ariaLabel="위치 권한"
              options={LOCATION_OPTIONS}
              value={draft.locationPermission}
              onChange={(locationPermission) => update({ locationPermission })}
            />
          }
        />

        <SettingRow
          stacked
          label="검색 기록 보관"
          description="보관 기간이 지난 검색 기록은 자동으로 지워져요."
          control={
            <SegmentedControl
              stretch
              ariaLabel="검색 기록 보관"
              options={RETENTION_OPTIONS}
              value={draft.historyRetention}
              onChange={(historyRetention) => update({ historyRetention })}
            />
          }
        />

        <SettingRow
          label="내 데이터 내보내기"
          description="저장한 여행과 북마크를 JSON 파일로 받아요."
          control={
            <Button
              size="sm"
              variant="outline"
              onClick={() => showToast('데이터 내보내기를 준비하고 있어요.', 'success')}
            >
              내보내기
            </Button>
          }
        />

        <SettingRow
          label="검색 기록 지우기"
          description="최근 검색 목록을 즉시 비워요."
          control={
            <Button
              size="sm"
              variant="outline"
              onClick={() => showToast('검색 기록을 지웠어요.', 'success')}
            >
              지우기
            </Button>
          }
        />
      </div>
    </SettingsPanel>
  )
}
