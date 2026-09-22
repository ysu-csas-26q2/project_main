import type { ReactNode } from 'react'
import './SettingRow.css'

export interface SettingRowProps {
  label: ReactNode
  description?: ReactNode
  /** 우측 컨트롤 (스위치 · 버튼 · 값) */
  control?: ReactNode
  /** 컨트롤을 라벨 아래 전체 폭으로 배치할 때 */
  stacked?: boolean
  children?: ReactNode
}

/** 설정 화면의 한 줄. 라벨 + 설명 + 우측 컨트롤 구조를 통일한다. */
export function SettingRow({
  label,
  description,
  control,
  stacked = false,
  children,
}: SettingRowProps) {
  return (
    <div className={`setting-row ${stacked ? 'setting-row--stacked' : ''}`}>
      <div className="setting-row__main">
        <span className="setting-row__label">{label}</span>
        {description && <span className="setting-row__desc">{description}</span>}
      </div>
      {control && <div className="setting-row__control">{control}</div>}
      {children && <div className="setting-row__body">{children}</div>}
    </div>
  )
}
