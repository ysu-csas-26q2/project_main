import { useState } from 'react'
import { SettingRow, Switch, TextField } from '@/components/ui'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { useSettingsDraft } from '@/hooks/useSettingsDraft'
import { useToast } from '@/context/ToastContext'
import {
  hasErrors,
  validatePasswordChange,
  type FieldErrors,
} from '@/lib/validation'

const emptyForm = { current: '', next: '', confirm: '' }

/** 설정 · 보안 및 비밀번호 */
export function SecurityPage() {
  const { draft, update, dirty, save, cancel } = useSettingsDraft('security')
  const { showToast } = useToast()

  const [form, setForm] = useState(emptyForm)
  const [errors, setErrors] = useState<FieldErrors>({})

  const formTouched = Object.values(form).some(Boolean)

  const handleSave = () => {
    if (formTouched) {
      const nextErrors = validatePasswordChange(form.current, form.next, form.confirm)
      setErrors(nextErrors)
      if (hasErrors(nextErrors)) return
      setForm(emptyForm)
      showToast('비밀번호를 변경했어요.', 'success')
    }
    if (dirty) save()
    else if (formTouched) showToast('변경 사항을 저장했어요.', 'success')
  }

  const handleCancel = () => {
    setForm(emptyForm)
    setErrors({})
    cancel()
  }

  return (
    <SettingsPanel
      eyebrow="설정 · 보안 및 비밀번호"
      title="보안 및 비밀번호"
      description="안전한 비밀번호와 2단계 인증으로 계정을 보호하세요."
      actions={{
        dirty: dirty || formTouched,
        onSave: handleSave,
        onCancel: handleCancel,
      }}
    >
      <div className="panel-card">
        <SettingRow
          stacked
          label="비밀번호 변경"
          description="8자 이상, 현재 비밀번호와 다르게 설정해 주세요."
          control={
            <div className="security-form">
              <TextField
                label="현재 비밀번호"
                type="password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={form.current}
                error={errors.current}
                onChange={(e) => setForm((f) => ({ ...f, current: e.target.value }))}
              />
              <TextField
                label="새 비밀번호"
                type="password"
                autoComplete="new-password"
                placeholder="8자 이상 입력"
                value={form.next}
                error={errors.next}
                onChange={(e) => setForm((f) => ({ ...f, next: e.target.value }))}
              />
              <TextField
                label="새 비밀번호 확인"
                type="password"
                autoComplete="new-password"
                placeholder="한 번 더 입력"
                value={form.confirm}
                error={errors.confirm}
                onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))}
              />
            </div>
          }
        />

        <SettingRow
          label="2단계 인증"
          description="로그인 시 인증 코드를 확인해요."
          control={
            <Switch
              label="2단계 인증"
              checked={draft.twoFactor}
              onChange={(twoFactor) => update({ twoFactor })}
            />
          }
        />
      </div>
    </SettingsPanel>
  )
}
