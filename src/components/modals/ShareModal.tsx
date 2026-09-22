import { useState } from 'react'
import { Avatar, Badge, Button, Modal, TextField } from '@/components/ui'
import { SHARE_LINK } from '@/data/trips'
import { useTrip } from '@/context/TripContext'
import { useToast } from '@/context/ToastContext'
import { isValidEmail } from '@/lib/validation'
import './ShareModal.css'

export interface ShareModalProps {
  open: boolean
  onClose: () => void
}

/** 여행 일정 공유하기 */
export function ShareModal({ open, onClose }: ShareModalProps) {
  const { invitees, inviteByEmail, removeInvitee } = useTrip()
  const { showToast } = useToast()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string>()

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(`https://${SHARE_LINK}`)
      showToast('공유 링크를 복사했어요.', 'success')
    } catch {
      showToast('복사에 실패했어요. 링크를 직접 선택해 주세요.', 'danger')
    }
  }

  const invite = () => {
    if (!isValidEmail(email)) {
      setError('이메일 형식을 확인해 주세요.')
      return
    }
    const result = inviteByEmail(email)
    if (!result.ok) {
      setError(result.reason)
      return
    }
    setEmail('')
    setError(undefined)
    showToast('초대 메일을 보냈어요.', 'success')
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title="여행 일정 공유하기"
      description="링크를 보내거나 함께 여행할 사람을 초대해 보세요."
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            취소
          </Button>
          <Button onClick={onClose}>완료</Button>
        </>
      }
    >
      <div className="share__block">
        <span className="share__label">공유 링크</span>
        <div className="share__link">
          <input className="share__link-input" readOnly value={SHARE_LINK} />
          <Button size="sm" variant="secondary" onClick={copyLink}>
            복사
          </Button>
        </div>
      </div>

      <div className="share__block">
        <span className="share__label">이메일로 초대</span>
        <div className="share__invite">
          <TextField
            className="share__invite-field"
            type="email"
            placeholder="이메일 주소를 입력하세요"
            value={email}
            error={error}
            onChange={(e) => {
              setEmail(e.target.value)
              setError(undefined)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                invite()
              }
            }}
          />
          <Button onClick={invite}>초대</Button>
        </div>
      </div>

      <div className="share__block">
        <span className="share__label">초대된 사람</span>
        <ul className="share__people">
          {invitees.map((invitee) => (
            <li className="share__person" key={invitee.id}>
              <Avatar name={invitee.name} size="sm" />
              <span className="share__person-text">
                <span className="share__person-name">{invitee.name}</span>
                <span className="share__person-email">{invitee.email}</span>
              </span>
              <Badge tone={invitee.status === 'joined' ? 'success' : 'neutral'}>
                {invitee.status === 'joined' ? '참여 중' : '초대됨'}
              </Badge>
              <button
                type="button"
                className="share__person-remove"
                aria-label={`${invitee.name} 초대 취소`}
                onClick={() => removeInvitee(invitee.id)}
              >
                ✕
              </button>
            </li>
          ))}
          {invitees.length === 0 && (
            <li className="share__empty">아직 초대한 사람이 없어요.</li>
          )}
        </ul>
      </div>
    </Modal>
  )
}
