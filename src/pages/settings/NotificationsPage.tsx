import { useState } from 'react'
import { Button, SegmentedControl, SettingRow, Switch, TextField } from '@/components/ui'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { useSettingsDraft } from '@/hooks/useSettingsDraft'
import { formatTimeKo } from '@/lib/format'

const LEAD_OPTIONS = [
  { value: 1, label: '1일 전' },
  { value: 3, label: '3일 전' },
  { value: 7, label: '7일 전' },
]

/** 설정 · 알림 */
export function NotificationsPage() {
  const { draft, update, dirty, save, cancel } = useSettingsDraft('notification')
  const [editingTiming, setEditingTiming] = useState(false)

  return (
    <SettingsPanel
      eyebrow="설정 · 알림"
      title="알림"
      description="필요한 소식만 원하는 시간에 받아보세요."
      actions={{
        dirty,
        onSave: () => {
          save()
          setEditingTiming(false)
        },
        onCancel: () => {
          cancel()
          setEditingTiming(false)
        },
      }}
    >
      <div className="panel-card">
        <SettingRow
          label="여행 일정 알림"
          description="출발 전 일정과 준비물을 알려드려요."
          control={
            <Switch
              label="여행 일정 알림"
              checked={draft.schedule}
              onChange={(schedule) => update({ schedule })}
            />
          }
        />

        <SettingRow
          label="맞춤 추천 알림"
          description="새로운 여행지와 코스를 추천해요."
          control={
            <Switch
              label="맞춤 추천 알림"
              checked={draft.recommendation}
              onChange={(recommendation) => update({ recommendation })}
            />
          }
        />

        <SettingRow
          label="보안 알림"
          description="새 로그인과 계정 변경을 알려드려요."
          control={
            <Switch
              label="보안 알림"
              checked={draft.security}
              onChange={(security) => update({ security })}
            />
          }
        />

        <SettingRow
          label="알림 시점"
          description={`출발 ${draft.leadDays}일 전 · ${formatTimeKo(draft.time)}`}
          control={
            <Button
              size="sm"
              variant={editingTiming ? 'secondary' : 'outline'}
              onClick={() => setEditingTiming((v) => !v)}
            >
              {editingTiming ? '완료' : '변경'}
            </Button>
          }
        />

        {editingTiming && (
          <SettingRow
            stacked
            label="알림 시점 조정"
            description="출발 며칠 전, 몇 시에 알릴지 정해요."
            control={
              <div className="notif-timing">
                <SegmentedControl
                  ariaLabel="알림 시점"
                  options={LEAD_OPTIONS}
                  value={draft.leadDays}
                  onChange={(leadDays) => update({ leadDays })}
                />
                <TextField
                  type="time"
                  value={draft.time}
                  onChange={(e) => update({ time: e.target.value })}
                />
              </div>
            }
          />
        )}
      </div>
    </SettingsPanel>
  )
}
