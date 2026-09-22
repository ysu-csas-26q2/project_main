import type { ReactNode } from 'react'
import { Sidebar } from './Sidebar'
import './AppShell.css'

export interface AppShellProps {
  children: ReactNode
}

/** 로그인 이후 화면의 기본 골격: 좌측 사이드바 + 본문 */
export function AppShell({ children }: AppShellProps) {
  return (
    <div className="shell">
      <Sidebar />
      <div className="shell__main">{children}</div>
    </div>
  )
}
