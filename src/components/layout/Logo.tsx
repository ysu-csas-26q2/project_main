import { Link } from 'react-router-dom'
import './Logo.css'

export interface LogoProps {
  /** 링크로 감쌀지 여부 (로그인 화면에서는 정적 표시) */
  to?: string
  size?: 'sm' | 'md'
}

export function Logo({ to, size = 'sm' }: LogoProps) {
  const content = (
    <>
      <span className="logo__mark" aria-hidden="true">
        ↗
      </span>
      <span className="logo__text">여정</span>
    </>
  )

  const className = `logo logo--${size}`

  return to ? (
    <Link className={className} to={to} aria-label="여정 홈으로">
      {content}
    </Link>
  ) : (
    <span className={className}>{content}</span>
  )
}
