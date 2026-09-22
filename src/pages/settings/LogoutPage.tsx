import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui'
import { ConfirmDialog } from '@/components/modals/ConfirmDialog'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'

/** 설정 · 로그아웃 확인 */
export function LogoutPage() {
  const navigate = useNavigate()
  const { logout } = useAuth()
  const { showToast } = useToast()
  const [open, setOpen] = useState(false)

  const confirm = () => {
    logout()
    showToast('로그아웃했어요.', 'success')
    navigate('/login', { replace: true })
  }

  return (
    <SettingsPanel
      eyebrow="설정 · 로그아웃 확인"
      title="로그아웃"
      description="현재 기기에서 계정 연결을 안전하게 종료합니다."
    >
      <div className="confirm-card">
        <p className="confirm-card__note">
          북마크 여행과 저장된 일정은 계정에 안전하게 유지됩니다.
        </p>
        <ul className="confirm-card__list">
          <li>다시 로그인하면 저장한 여행을 그대로 이어서 볼 수 있어요.</li>
          <li>공유한 링크는 로그아웃 후에도 계속 열립니다.</li>
        </ul>
        <div className="confirm-card__actions">
          <Button variant="outline" onClick={() => navigate('/settings')}>
            취소
          </Button>
          <Button onClick={() => setOpen(true)}>로그아웃</Button>
        </div>
      </div>

      <ConfirmDialog
        open={open}
        title="이 기기에서 로그아웃할까요?"
        description="로그아웃해도 북마크 여행과 저장된 일정은 그대로 남아 있어요."
        confirmLabel="로그아웃"
        onConfirm={confirm}
        onClose={() => setOpen(false)}
      />
    </SettingsPanel>
  )
}
