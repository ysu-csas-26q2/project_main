import { SegmentedControl, SettingRow, Switch } from '@/components/ui'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { useSettingsDraft } from '@/hooks/useSettingsDraft'
import { DETAIL_LABEL } from '@/lib/settingsLabels'
import type { DetailLevel, PlannerSettings } from '@/types'

const COURSE_OPTIONS: { value: PlannerSettings['courseCount']; label: string }[] = [
  { value: 1, label: '1개' },
  { value: 3, label: '3개' },
  { value: 5, label: '5개' },
]

const DETAIL_OPTIONS = (Object.keys(DETAIL_LABEL) as DetailLevel[]).map((value) => ({
  value,
  label: DETAIL_LABEL[value],
}))

/** 설정 · AI 플래너 응답 */
export function AiPlannerPage() {
  const { draft, update, dirty, save, cancel } = useSettingsDraft('planner')

  return (
    <SettingsPanel
      eyebrow="설정 · AI 플래너 응답"
      title="AI 플래너 응답"
      description="AI가 제안하는 여행 코스의 양과 설명 방식을 조정해요."
      actions={{ dirty, onSave: save, onCancel: cancel }}
    >
      <div className="panel-card">
        <SettingRow
          stacked
          label="추천 코스 수"
          description="한 번에 제안받을 코스 개수예요."
          control={
            <SegmentedControl
              stretch
              ariaLabel="추천 코스 수"
              options={COURSE_OPTIONS}
              value={draft.courseCount}
              onChange={(courseCount) => update({ courseCount })}
            />
          }
        />

        <SettingRow
          stacked
          label="설명 상세도"
          description="일정 설명의 길이를 정해요."
          control={
            <SegmentedControl
              stretch
              ariaLabel="설명 상세도"
              options={DETAIL_OPTIONS}
              value={draft.detailLevel}
              onChange={(detailLevel) => update({ detailLevel })}
            />
          }
        />

        <SettingRow
          label="이동 경로 정보 포함"
          description="교통편과 예상 이동 시간을 함께 표시해요."
          control={
            <Switch
              label="이동 경로 정보 포함"
              checked={draft.includeRouteInfo}
              onChange={(includeRouteInfo) => update({ includeRouteInfo })}
            />
          }
        />
      </div>
    </SettingsPanel>
  )
}
