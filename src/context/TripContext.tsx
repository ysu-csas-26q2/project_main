import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import {
  bookmarkedTrips as seedBookmarks,
  busanTrip,
  initialInvitees,
  initialMessages,
  recentTrips as seedRecents,
} from '@/data/trips'
import { generateReply, nextId } from '@/lib/aiPlanner'
import type { ChatMessage, Invitee, Trip, TripSummary } from '@/types'

/** 우측 패널의 탭 (타임라인 / 지도 / 동선) */
export type PlannerView = 'timeline' | 'map' | 'route'

/** 지도 뷰의 Day 필터 — 'all' 이면 전체 동선 */
export type DayFilter = 'all' | number

interface TripContextValue {
  trip: Trip
  recents: TripSummary[]
  bookmarks: TripSummary[]
  activeTripId: string
  messages: ChatMessage[]
  isReplying: boolean
  view: PlannerView
  selectedDay: number
  dayFilter: DayFilter
  invitees: Invitee[]

  selectTrip: (id: string) => void
  createTrip: () => void
  toggleBookmark: (id: string) => void
  sendMessage: (text: string) => void
  selectCourse: (courseId: string) => void
  setView: (view: PlannerView) => void
  setSelectedDay: (day: number) => void
  setDayFilter: (filter: DayFilter) => void
  inviteByEmail: (email: string) => { ok: boolean; reason?: string }
  removeInvitee: (id: string) => void
}

const TripContext = createContext<TripContextValue | null>(null)

/** AI 응답 지연 시간(ms). 실제 API 연결 시 제거. */
const REPLY_DELAY = 700

export function TripProvider({ children }: { children: ReactNode }) {
  const [trip, setTrip] = useState<Trip>(busanTrip)
  const [recents, setRecents] = useState<TripSummary[]>(seedRecents)
  const [bookmarks, setBookmarks] = useState<TripSummary[]>(seedBookmarks)
  const [activeTripId, setActiveTripId] = useState(busanTrip.id)
  const [messages, setMessages] = useState<ChatMessage[]>(initialMessages)
  const [isReplying, setIsReplying] = useState(false)
  const [view, setView] = useState<PlannerView>('timeline')
  const [selectedDay, setSelectedDay] = useState(1)
  const [dayFilter, setDayFilter] = useState<DayFilter>('all')
  const [invitees, setInvitees] = useState<Invitee[]>(initialInvitees)

  /** AI 응답을 만들 때 참조할 최신 여행 스냅샷 */
  const tripRef = useRef(trip)
  useEffect(() => {
    tripRef.current = trip
  }, [trip])

  const selectTrip = useCallback((id: string) => {
    setActiveTripId(id)
    setSelectedDay(1)
    setDayFilter('all')
  }, [])

  const createTrip = useCallback(() => {
    setActiveTripId('new')
    setMessages([])
    setView('timeline')
    setSelectedDay(1)
    setDayFilter('all')
  }, [])

  const toggleBookmark = useCallback((id: string) => {
    const findIn = (list: TripSummary[]) => list.find((t) => t.id === id)
    const fromBookmarks = findIn(bookmarks)

    if (fromBookmarks) {
      setBookmarks((prev) => prev.filter((t) => t.id !== id))
      setRecents((prev) =>
        prev.some((t) => t.id === id)
          ? prev
          : [{ ...fromBookmarks, bookmarked: false }, ...prev],
      )
      return
    }

    const fromRecents = findIn(recents)
    if (fromRecents) {
      setBookmarks((prev) => [
        ...prev,
        { ...fromRecents, bookmarked: true, meta: `${fromRecents.transport} · 저장됨` },
      ])
    }
  }, [bookmarks, recents])

  const sendMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || isReplying) return

      const userMessage: ChatMessage = { id: nextId('user'), role: 'user', text: trimmed }
      const typing: ChatMessage = {
        id: nextId('typing'),
        role: 'ai',
        text: '일정을 정리하고 있어요…',
        pending: true,
      }
      setMessages((prev) => [...prev, userMessage, typing])
      setIsReplying(true)

      window.setTimeout(() => {
        /* 상태 업데이터는 순수해야 하므로(StrictMode 이중 호출) ref 로 최신 여행을 읽는다 */
        const reply = generateReply(trimmed, tripRef.current)
        setMessages((prev) => [...prev.filter((m) => m.id !== typing.id), reply.message])
        if (reply.apply) setTrip((prev) => reply.apply!(prev))
        setIsReplying(false)
      }, REPLY_DELAY)
    },
    [isReplying],
  )

  const selectCourse = useCallback((courseId: string) => {
    setTrip((prev) => {
      const course = prev.courses.find((c) => c.id === courseId)
      if (!course || prev.courseId === courseId) return prev
      return { ...prev, courseId, title: course.tagline }
    })
  }, [])

  const inviteByEmail = useCallback<TripContextValue['inviteByEmail']>(
    (email) => {
      const normalized = email.trim().toLowerCase()
      if (invitees.some((i) => i.email.toLowerCase() === normalized)) {
        return { ok: false, reason: '이미 초대한 이메일이에요.' }
      }
      setInvitees((prev) => [
        ...prev,
        {
          id: nextId('invitee'),
          name: normalized.split('@')[0] ?? '초대한 사람',
          email: email.trim(),
          status: 'invited',
        },
      ])
      return { ok: true }
    },
    [invitees],
  )

  const removeInvitee = useCallback(
    (id: string) => setInvitees((prev) => prev.filter((i) => i.id !== id)),
    [],
  )

  const value = useMemo<TripContextValue>(
    () => ({
      trip,
      recents,
      bookmarks,
      activeTripId,
      messages,
      isReplying,
      view,
      selectedDay,
      dayFilter,
      invitees,
      selectTrip,
      createTrip,
      toggleBookmark,
      sendMessage,
      selectCourse,
      setView,
      setSelectedDay,
      setDayFilter,
      inviteByEmail,
      removeInvitee,
    }),
    [
      trip,
      recents,
      bookmarks,
      activeTripId,
      messages,
      isReplying,
      view,
      selectedDay,
      dayFilter,
      invitees,
      selectTrip,
      createTrip,
      toggleBookmark,
      sendMessage,
      selectCourse,
      inviteByEmail,
      removeInvitee,
    ],
  )

  return <TripContext.Provider value={value}>{children}</TripContext.Provider>
}

export function useTrip() {
  const ctx = useContext(TripContext)
  if (!ctx) throw new Error('useTrip 는 TripProvider 안에서만 사용할 수 있어요.')
  return ctx
}
