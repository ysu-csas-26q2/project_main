import type { ReactNode } from 'react'
import { Button } from '@/components/ui'
import './SettingsPanel.css'

export interface SettingsPanelProps {
  /** "설정 · 외관 및 접근성" 형태의 상단 라벨 */
  eyebrow: string
  title: string
  description: string
  children: ReactNode
  /** 저장/취소 액션 (확인 전용 화면에서는 생략) */
  actions?: {
    dirty: boolean
    onSave: () => void
    onCancel: () => void
  }
}

/** 설정 하위 화면의 공통 틀 (제목 + 본문 카드 + 저장 바) */
export function SettingsPanel({
  eyebrow,
  title,
  description,
  children,
  actions,
}: SettingsPanelProps) {
  return (
    <section className="panel">
      <header className="panel__header">
        <p className="panel__eyebrow">{eyebrow}</p>
        <h1 className="panel__title">{title}</h1>
        <p className="panel__description">{description}</p>
      </header>

      <div className="panel__body">{children}</div>

      {actions && (
        <footer className="panel__footer">
          <span className="panel__footer-note">
            {actions.dirty
              ? '저장하지 않은 변경 사항이 있어요.'
              : '변경 사항은 저장 후 바로 반영돼요.'}
          </span>
          <div className="panel__footer-actions">
            <Button variant="outline" disabled={!actions.dirty} onClick={actions.onCancel}>
              취소
            </Button>
            <Button disabled={!actions.dirty} onClick={actions.onSave}>
              저장
            </Button>
          </div>
        </footer>
      )}
    </section>
  )
}
