import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Checkbox } from '@/components/ui'
import { ConfirmDialog } from '@/components/modals/ConfirmDialog'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { useToast } from '@/context/ToastContext'

/** 설정 · 계정 삭제 확인 */
export function DeleteAccountPage() {
  const navigate = useNavigate()
  const { deleteAccount } = useAuth()
  const { resetAll } = useSettings()
  const { showToast } = useToast()

  const [agreed, setAgreed] = useState(false)
  const [open, setOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const confirm = async () => {
    setDeleting(true)
    try {
      await deleteAccount()
      resetAll()
      showToast('계정을 삭제했어요.', 'danger')
      navigate('/signup', { replace: true })
    } catch (err) {
      setOpen(false)
      showToast(err instanceof Error ? err.message : '계정 삭제에 실패했어요.', 'danger')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <SettingsPanel
      eyebrow="설정 · 계정 삭제 확인"
      title="계정 삭제"
      description="계정을 삭제하면 되돌릴 수 없습니다. 삭제 전에 필요한 일정은 따로 확인해 두세요."
    >
      <div className="confirm-card confirm-card--danger">
        <p className="confirm-card__note">
          저장된 여행 일정과 AI 대화, 북마크, 기본 출발지 설정과 계정 정보가 영구적으로 삭제돼요.
        </p>
        <ul className="confirm-card__list">
          <li>삭제 즉시 로그아웃되며, 이 계정으로 다시 로그인할 수 없어요.</li>
          <li>동일한 이메일로 다시 가입해도 이전 데이터는 복구되지 않아요.</li>
        </ul>

        <Checkbox
          label="위 내용을 확인했으며 계정 삭제에 동의합니다"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
        />

        <div className="confirm-card__actions">
          <Button variant="outline" onClick={() => navigate('/settings')}>
            취소
          </Button>
          <Button variant="danger" disabled={!agreed || deleting} onClick={() => setOpen(true)}>
            계정 영구 삭제
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={open}
        tone="danger"
        title="계정을 영구 삭제할까요?"
        description="저장된 여행 일정과 AI 대화, 북마크, 기본 출발지 설정과 계정 정보가 영구적으로 삭제돼요."
        confirmLabel="계정 영구 삭제"
        onConfirm={() => void confirm()}
        onClose={() => setOpen(false)}
      />
    </SettingsPanel>
  )
}
