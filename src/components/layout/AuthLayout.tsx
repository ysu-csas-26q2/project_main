import type { ReactNode } from 'react'
import { Logo } from './Logo'
import './AuthLayout.css'

export interface AuthLayoutProps {
  /** 히어로 영역 문구 (줄바꿈은 배열로) */
  heroLines: string[]
  title: string
  description: string
  /** 히어로 배경 분위기 */
  variant?: 'login' | 'signup'
  children: ReactNode
  footer: ReactNode
}

/** 로그인 · 회원가입 공통 레이아웃 (히어로 + 폼 카드) */
export function AuthLayout({
  heroLines,
  title,
  description,
  variant = 'login',
  children,
  footer,
}: AuthLayoutProps) {
  return (
    <main className="auth">
      <div className="auth__card">
        <div className={`auth__hero auth__hero--${variant}`}>
          <Logo />
          <h1 className="auth__hero-title">
            {heroLines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h1>
        </div>

        <div className="auth__body">
          <header className="auth__header">
            <h2 className="auth__title">{title}</h2>
            <p className="auth__description">{description}</p>
          </header>
          {children}
        </div>

        <footer className="auth__footer">{footer}</footer>
      </div>
    </main>
  )
}
