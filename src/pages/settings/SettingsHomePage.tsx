import { Link } from 'react-router-dom'
import { Avatar, Button } from '@/components/ui'
import { SettingsPanel } from '@/components/settings/SettingsPanel'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { summarize } from '@/lib/settingsLabels'
import './SettingsHomePage.css'

interface SummaryCard {
  to: string
  label: string
  value: string
}

/** 설정 홈 — 각 섹션의 현재 값을 한눈에 */
export function SettingsHomePage() {
  const { user } = useAuth()
  const { settings } = useSettings()
  const summary = summarize(settings)

  const cards: SummaryCard[] = [
    { to: '/settings/departure', label: '기본 출발지 및 교통', value: summary.departure },
    { to: '/settings/style', label: '여행 스타일 및 예산', value: summary.style },
    { to: '/settings/planner', label: 'AI 플래너 응답', value: summary.planner },
    {
      to: '/settings/notifications',
      label: '알림',
      value: `${summary.notification} · ${summary.notificationTime}`,
    },
    { to: '/settings/appearance', label: '외관 및 접근성', value: summary.appearance },
    { to: '/settings/privacy', label: '개인정보 및 데이터', value: summary.privacy },
    { to: '/settings/security', label: '보안 및 비밀번호', value: summary.security },
  ]

  return (
    <SettingsPanel
      eyebrow="여행 플래너 · 설정"
      title="설정 홈"
      description="여행 계획에 필요한 기본값과 계정 환경을 한눈에 관리하세요."
    >
      <section className="profile-card">
        <Avatar name={user?.name ?? '여정'} emoji={user?.avatarEmoji} size="lg" />
        <div className="profile-card__text">
          <strong className="profile-card__name">{user?.name}</strong>
          <span className="profile-card__email">{user?.email}</span>
        </div>
        <Link to="/settings/security">
          <Button variant="outline" size="sm">
            프로필 수정
          </Button>
        </Link>
      </section>

      <div className="summary-grid">
        {cards.map((card) => (
          <Link className="summary-card" key={card.to} to={card.to}>
            <span className="summary-card__label">{card.label}</span>
            <span className="summary-card__value">{card.value}</span>
            <span className="summary-card__arrow" aria-hidden="true">
              ›
            </span>
          </Link>
        ))}
      </div>

      <div className="summary-danger">
        <Link className="summary-danger__item" to="/settings/logout">
          로그아웃
          <span aria-hidden="true">›</span>
        </Link>
        <Link
          className="summary-danger__item summary-danger__item--danger"
          to="/settings/delete-account"
        >
          계정 삭제
          <span aria-hidden="true">›</span>
        </Link>
      </div>
    </SettingsPanel>
  )
}
