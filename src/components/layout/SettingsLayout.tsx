import { NavLink, Outlet } from 'react-router-dom'
import { Avatar } from '@/components/ui'
import { Logo } from './Logo'
import { settingsNav } from '@/data/settings'
import { useAuth } from '@/context/AuthContext'
import './SettingsLayout.css'

/** 설정 화면 레이아웃 — 좌측 설정 내비 + 우측 본문 */
export function SettingsLayout() {
  const { user } = useAuth()

  return (
    <div className="settings">
      <aside className="settings__nav">
        <div className="settings__nav-top">
          <Logo to="/planner" />
          <p className="settings__nav-title">설정</p>
          <p className="settings__nav-user">
            {user?.name} · {user?.email}
          </p>
        </div>

        <nav className="settings__nav-list scroll-y" aria-label="설정 메뉴">
          {settingsNav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/settings'}
              className={({ isActive }) =>
                [
                  'settings__nav-item',
                  item.danger ? 'settings__nav-item--danger' : '',
                  isActive ? 'is-active' : '',
                ]
                  .filter(Boolean)
                  .join(' ')
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <NavLink className="settings__nav-back" to="/planner">
          ← 여행 플래너로 돌아가기
        </NavLink>
      </aside>

      <main className="settings__main scroll-y">
        <header className="settings__topbar">
          <span className="settings__breadcrumb">여행 플래너 · 설정</span>
          <Avatar name={user?.name ?? '여정'} emoji={user?.avatarEmoji} size="sm" />
        </header>

        <div className="settings__body">
          <Outlet />
        </div>
      </main>
    </div>
  )
}
