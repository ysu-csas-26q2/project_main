import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import './Modal.css'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  description?: string
  /** 상단 경고 아이콘 (계정 삭제 등) */
  tone?: 'default' | 'danger'
  /** 하단 액션 영역 */
  footer?: ReactNode
  size?: 'sm' | 'md' | 'lg'
  children?: ReactNode
}

export function Modal({
  open,
  onClose,
  title,
  description,
  tone = 'default',
  footer,
  size = 'md',
  children,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null)

  /* ESC 닫기 + 배경 스크롤 잠금 + 최초 포커스 이동 */
  useEffect(() => {
    if (!open) return

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKeyDown)

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    /* 입력칸이 있으면 거기에, 없으면 첫 액션 버튼에 포커스를 준다 (닫기 버튼은 제외) */
    const panel = panelRef.current
    const focusTarget =
      panel?.querySelector<HTMLElement>('input:not([readonly]), textarea, select') ??
      panel?.querySelector<HTMLElement>('.modal__footer button')
    focusTarget?.focus()

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onClose])

  if (!open) return null

  return createPortal(
    <div className="modal" role="presentation" onMouseDown={onClose}>
      <div
        ref={panelRef}
        className={`modal__panel modal__panel--${size}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="modal__header">
          {tone === 'danger' && (
            <span className="modal__badge" aria-hidden="true">
              !
            </span>
          )}
          <div>
            <h2 className="modal__title" id="modal-title">
              {title}
            </h2>
            {description && <p className="modal__description">{description}</p>}
          </div>
          <button type="button" className="modal__close" aria-label="닫기" onClick={onClose}>
            ✕
          </button>
        </header>

        {children && <div className="modal__body scroll-y">{children}</div>}
        {footer && <footer className="modal__footer">{footer}</footer>}
      </div>
    </div>,
    document.body,
  )
}
