import { SegmentedControl, SettingRow, Switch } from '@/components/ui'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { useSettingsDraft } from '@/hooks/useSettingsDraft'
import { FONT_LABEL, THEME_LABEL } from '@/lib/settingsLabels'
import type { FontSizePreference, ThemePreference } from '@/types'

const THEME_OPTIONS = (['light', 'dark', 'system'] as ThemePreference[]).map((value) => ({
  value,
  label: THEME_LABEL[value],
}))

const FONT_OPTIONS = (['small', 'medium', 'large'] as FontSizePreference[]).map(
  (value) => ({ value, label: FONT_LABEL[value] }),
)

/** 설정 · 외관 및 접근성 */
export function AppearancePage() {
  const { draft, update, dirty, save, cancel } = useSettingsDraft('appearance')

  return (
    <SettingsPanel
      eyebrow="설정 · 외관 및 접근성"
      title="외관 및 접근성"
      description="화면을 편안하게 읽을 수 있도록 표시 방식을 선택해요."
      actions={{ dirty, onSave: save, onCancel: cancel }}
    >
      <div className="panel-card">
        <SettingRow
          stacked
          label="테마"
          description="시스템을 고르면 기기 설정을 따라가요."
          control={
            <SegmentedControl
              stretch
              ariaLabel="테마"
              options={THEME_OPTIONS}
              value={draft.theme}
              onChange={(theme) => update({ theme })}
            />
          }
        />

        <SettingRow
          stacked
          label="글자 크기"
          description="저장하면 앱 전체 글자 크기가 바뀌어요."
          control={
            <SegmentedControl
              stretch
              ariaLabel="글자 크기"
              options={FONT_OPTIONS}
              value={draft.fontSize}
              onChange={(fontSize) => update({ fontSize })}
            />
          }
        />

        <SettingRow
          label="고대비 모드"
          description="텍스트와 컨트롤의 대비를 높여요."
          control={
            <Switch
              label="고대비 모드"
              checked={draft.highContrast}
              onChange={(highContrast) => update({ highContrast })}
            />
          }
        />
      </div>
    </SettingsPanel>
  )
}
