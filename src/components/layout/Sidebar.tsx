import { Link, useNavigate } from 'react-router-dom'
import { Avatar } from '@/components/ui'
import { Logo } from './Logo'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { useTrip } from '@/context/TripContext'
import type { TripSummary } from '@/types'
import './Sidebar.css'

interface TripListProps {
  heading: string
  trips: TripSummary[]
  activeTripId: string
  loading: boolean
  onSelect: (id: string) => void
  onToggleBookmark: (id: string) => void
  onDelete: (trip: TripSummary) => void
}

function TripList({
  heading,
  trips,
  activeTripId,
  loading,
  onSelect,
  onToggleBookmark,
  onDelete,
}: TripListProps) {
  return (
    <section className="sidebar__section">
      <h2 className="sidebar__heading">{heading}</h2>
      <ul className="sidebar__list">
        {trips.map((trip) => (
          <li key={trip.id}>
            <div className={`trip-item ${trip.id === activeTripId ? 'is-active' : ''}`}>
              <button
                type="button"
                className="trip-item__main"
                onClick={() => onSelect(trip.id)}
              >
                <span className="trip-item__emoji" aria-hidden="true">
                  {trip.emoji}
                </span>
                <span className="trip-item__text">
                  <span className="trip-item__title">{trip.title}</span>
                  <span className="trip-item__meta">{trip.meta}</span>
                </span>
              </button>
              <button
                type="button"
                className="trip-item__star"
                aria-label={
                  trip.bookmarked
                    ? `${trip.title} 북마크 해제`
                    : `${trip.title} 북마크에 저장`
                }
                aria-pressed={trip.bookmarked}
                onClick={() => onToggleBookmark(trip.id)}
              >
                {trip.bookmarked ? '★' : '☆'}
              </button>
              <button
                type="button"
                className="trip-item__delete"
                aria-label={`${trip.title} 삭제`}
                onClick={() => onDelete(trip)}
              >
                ×
              </button>
            </div>
          </li>
        ))}
        {trips.length === 0 && (
          <li className="sidebar__empty">{loading ? '불러오는 중…' : '아직 없어요.'}</li>
        )}
      </ul>
    </section>
  )
}

/** 좌측 고정 사이드바 — 여행 목록과 계정 진입점 */
export function Sidebar() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { showToast } = useToast()
  const {
    recents,
    bookmarks,
    activeTripId,
    isLoadingList,
    selectTrip,
    createTrip,
    toggleBookmark,
    deleteTrip,
  } = useTrip()

  const handleSelect = (id: string) => {
    selectTrip(id)
    navigate('/planner')
  }

  const handleDelete = (trip: TripSummary) => {
    if (!window.confirm(`"${trip.title}" 여행과 대화를 삭제할까요?`)) return
    deleteTrip(trip.id)
      .then(() => showToast('여행을 삭제했어요.', 'success'))
      .catch(() => showToast('여행을 삭제하지 못했어요.', 'danger'))
  }

  return (
    <aside className="sidebar">
      <div className="sidebar__top">
        <Logo to="/planner" />
        <button
          type="button"
          className="sidebar__new"
          onClick={() => {
            createTrip()
            navigate('/planner')
          }}
        >
          <span aria-hidden="true">＋</span> 새 여행 만들기
        </button>
      </div>

      <div className="sidebar__scroll scroll-y">
        <TripList
          heading="최근 검색"
          trips={recents}
          activeTripId={activeTripId}
          loading={isLoadingList}
          onSelect={handleSelect}
          onToggleBookmark={toggleBookmark}
          onDelete={handleDelete}
        />
        <TripList
          heading="북마크 여행"
          trips={bookmarks}
          activeTripId={activeTripId}
          loading={isLoadingList}
          onSelect={handleSelect}
          onToggleBookmark={toggleBookmark}
          onDelete={handleDelete}
        />
      </div>

      <Link className="sidebar__account" to="/settings">
        <Avatar name={user?.name ?? '여정'} emoji={user?.avatarEmoji} size="sm" />
        <span className="sidebar__account-text">
          <span className="sidebar__account-name">{user?.name ?? '여정 사용자'}</span>
          <span className="sidebar__account-email">{user?.email}</span>
        </span>
        <span className="sidebar__gear" aria-hidden="true">
          ⚙
        </span>
      </Link>
    </aside>
  )
}
