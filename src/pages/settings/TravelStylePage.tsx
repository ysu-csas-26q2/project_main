import { ChipGroup, RangeSlider, SegmentedControl, SettingRow } from '@/components/ui'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { useSettingsDraft } from '@/hooks/useSettingsDraft'
import { formatWon } from '@/lib/format'
import { PACE_LABEL, STYLE_LABEL } from '@/lib/settingsLabels'
import type { TravelPace, TravelStyle } from '@/types'

const STYLE_OPTIONS = (Object.keys(STYLE_LABEL) as TravelStyle[]).map((value) => ({
  value,
  label: STYLE_LABEL[value],
}))

const PACE_OPTIONS = (Object.keys(PACE_LABEL) as TravelPace[]).map((value) => ({
  value,
  label: PACE_LABEL[value],
}))

const BUDGET_MIN = 30_000
const BUDGET_MAX = 400_000
const BUDGET_STEP = 10_000

/** 설정 · 여행 스타일 및 예산 */
export function TravelStylePage() {
  const { draft, update, dirty, save, cancel } = useSettingsDraft('style')

  return (
    <SettingsPanel
      eyebrow="설정 · 여행 스타일 및 예산"
      title="여행 스타일 및 예산"
      description="내 취향과 예산에 맞는 여행지를 추천받아 보세요."
      actions={{ dirty, onSave: save, onCancel: cancel }}
    >
      <div className="panel-card">
        <SettingRow
          stacked
          label="여행 스타일"
          description="관심 있는 테마를 모두 선택해 주세요."
          control={
            <ChipGroup
              requireOne
              ariaLabel="여행 스타일"
              options={STYLE_OPTIONS}
              value={draft.styles}
              onChange={(styles) => update({ styles })}
            />
          }
        />

        <SettingRow
          stacked
          label="여행 속도"
          description="하루에 소화할 일정의 양을 정해요."
          control={
            <SegmentedControl
              stretch
              ariaLabel="여행 속도"
              options={PACE_OPTIONS}
              value={draft.pace}
              onChange={(pace) => update({ pace })}
            />
          }
        />

        <SettingRow
          stacked
          label="1인 하루 예산"
          description={
            <>
              {formatWon(draft.budgetMin)} ~ {formatWon(draft.budgetMax)} · 범위 조정
            </>
          }
          control={
            <RangeSlider
              min={BUDGET_MIN}
              max={BUDGET_MAX}
              step={BUDGET_STEP}
              minGap={BUDGET_STEP}
              ariaLabelMin="하루 예산 하한"
              ariaLabelMax="하루 예산 상한"
              value={[draft.budgetMin, draft.budgetMax]}
              onChange={([budgetMin, budgetMax]) => update({ budgetMin, budgetMax })}
            />
          }
        />
      </div>
    </SettingsPanel>
  )
}
