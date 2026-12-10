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
import { initialInvitees } from '@/data/trips'
import { useAuth } from './AuthContext'
import { useSettings } from './SettingsContext'
import { useToast } from './ToastContext'
import { aiApi } from '@/lib/aiApi'
import { isApiError } from '@/lib/api'
import { nextId } from '@/lib/id'
import { tripsApi } from '@/lib/tripsApi'
import type { ChatMessage, Invitee, Trip, TripSummary } from '@/types'

/** 우측 패널의 탭 (타임라인 / 지도 / 동선) */
export type PlannerView = 'timeline' | 'map' | 'route'

/** 지도 뷰의 Day 필터 — 'all' 이면 전체 동선 */
export type DayFilter = 'all' | number

/** 아직 서버에 만들어지지 않은 새 대화의 activeTripId */
export const NEW_TRIP_ID = 'new'

interface TripContextValue {
  /** 현재 열려 있는 여행. 아직 일정이 없으면 null */
  trip: Trip | null
  /** 사이드바 · 최근 검색 (북마크되지 않은 여행) */
  recents: TripSummary[]
  /** 사이드바 · 북마크 여행 */
  bookmarks: TripSummary[]
  activeTripId: string
  messages: ChatMessage[]
  isReplying: boolean
  /** 목록을 처음 불러오는 중 */
  isLoadingList: boolean
  /** 사이드바에서 여행을 골라 불러오는 중 */
  isLoadingTrip: boolean
  view: PlannerView
  selectedDay: number
  dayFilter: DayFilter
  invitees: Invitee[]

  selectTrip: (id: string) => void
  createTrip: () => void
  toggleBookmark: (id: string) => void
  deleteTrip: (id: string) => Promise<void>
  sendMessage: (text: string) => void
  selectCourse: (courseId: string) => void
  setView: (view: PlannerView) => void
  setSelectedDay: (day: number) => void
  setDayFilter: (filter: DayFilter) => void
  inviteByEmail: (email: string) => { ok: boolean; reason?: string }
  removeInvitee: (id: string) => void
}

const TripContext = createContext<TripContextValue | null>(null)

const errorText = (err: unknown, fallback: string) =>
  isApiError(err) ? err.message : err instanceof Error ? err.message : fallback

export function TripProvider({ children }: { children: ReactNode }) {
  const { token } = useAuth()
  const { showToast } = useToast()
  const { planner, style } = useSettings().settings

  const [trip, setTrip] = useState<Trip | null>(null)
  const [summaries, setSummaries] = useState<TripSummary[]>([])
  const [activeTripId, setActiveTripId] = useState(NEW_TRIP_ID)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isReplying, setIsReplying] = useState(false)
  const [isLoadingList, setIsLoadingList] = useState(false)
  const [isLoadingTrip, setIsLoadingTrip] = useState(false)
  const [view, setView] = useState<PlannerView>('timeline')
  const [selectedDay, setSelectedDay] = useState(1)
  const [dayFilter, setDayFilter] = useState<DayFilter>('all')
  const [invitees, setInvitees] = useState<Invitee[]>(initialInvitees)

  /** 콜백 재생성을 줄이기 위해 최신 값을 ref 로 읽는다 */
  const tripRef = useRef(trip)
  const activeTripIdRef = useRef(activeTripId)
  useEffect(() => {
    tripRef.current = trip
  }, [trip])
  useEffect(() => {
    activeTripIdRef.current = activeTripId
  }, [activeTripId])

  const resetPlanner = useCallback(() => {
    setActiveTripId(NEW_TRIP_ID)
    setTrip(null)
    setMessages([])
    setView('timeline')
    setSelectedDay(1)
    setDayFilter('all')
  }, [])

  /* 로그인/로그아웃에 따라 목록을 불러오거나 모두 비운다 */
  useEffect(() => {
    if (!token) {
      setSummaries([])
      resetPlanner()
      return
    }

    let cancelled = false
    setIsLoadingList(true)
    tripsApi
      .list(token)
      .then(({ trips }) => {
        if (!cancelled) setSummaries(trips)
      })
      .catch((err: unknown) => {
        if (!cancelled) showToast(errorText(err, '여행 목록을 불러오지 못했어요.'), 'danger')
      })
      .finally(() => {
        if (!cancelled) setIsLoadingList(false)
      })

    return () => {
      cancelled = true
    }
  }, [token, resetPlanner, showToast])

  /** 목록에서 같은 id 를 갈아끼우거나 맨 앞에 추가 */
  const upsertSummary = useCallback((summary: TripSummary) => {
    setSummaries((prev) => [summary, ...prev.filter((t) => t.id !== summary.id)])
  }, [])

  const selectTrip = useCallback(
    (id: string) => {
      if (!token || id === activeTripIdRef.current) return

      setActiveTripId(id)
      setIsLoadingTrip(true)
      setSelectedDay(1)
      setDayFilter('all')

      tripsApi
        .get(token, id)
        .then(({ trip: loadedTrip, messages: loadedMessages, summary }) => {
          /* 불러오는 사이에 다른 여행으로 옮겼으면 무시 */
          if (activeTripIdRef.current !== id) return
          setTrip(loadedTrip)
          setMessages(loadedMessages)
          setView('timeline')
          setSummaries((prev) => prev.map((t) => (t.id === id ? summary : t)))
        })
        .catch((err: unknown) => {
          if (activeTripIdRef.current !== id) return
          showToast(errorText(err, '여행을 불러오지 못했어요.'), 'danger')
          if (isApiError(err) && err.status === 404) {
            setSummaries((prev) => prev.filter((t) => t.id !== id))
          }
          resetPlanner()
        })
        .finally(() => {
          if (activeTripIdRef.current === id) setIsLoadingTrip(false)
        })
    },
    [token, resetPlanner, showToast],
  )

  const createTrip = useCallback(() => {
    resetPlanner()
  }, [resetPlanner])

  const toggleBookmark = useCallback(
    (id: string) => {
      if (!token) return
      const current = summaries.find((t) => t.id === id)
      if (!current) return
      const next = !current.bookmarked

      /* 낙관적 갱신 후 서버 응답으로 확정 */
      setSummaries((prev) => prev.map((t) => (t.id === id ? { ...t, bookmarked: next } : t)))
      tripsApi
        .setBookmarked(token, id, next)
        .then(({ summary }) =>
          setSummaries((prev) => prev.map((t) => (t.id === id ? summary : t))),
        )
        .catch((err: unknown) => {
          setSummaries((prev) => prev.map((t) => (t.id === id ? current : t)))
          showToast(errorText(err, '북마크를 저장하지 못했어요.'), 'danger')
        })
    },
    [token, summaries, showToast],
  )

  const deleteTrip = useCallback(
    async (id: string) => {
      if (!token) return
      await tripsApi.remove(token, id)
      setSummaries((prev) => prev.filter((t) => t.id !== id))
      if (activeTripIdRef.current === id) resetPlanner()
    },
    [token, resetPlanner],
  )

  const sendMessage = useCallback(
    (text: string) => {
      const trimmed = text.trim()
      if (!trimmed || isReplying) return

      const tripId = activeTripIdRef.current === NEW_TRIP_ID ? null : activeTripIdRef.current

      /* 서버가 id 를 붙여 돌려주기 전까지 임시 id 로 표시 */
      const tempUser: ChatMessage = { id: nextId('user'), role: 'user', text: trimmed }
      const typing: ChatMessage = {
        id: nextId('typing'),
        role: 'ai',
        text: tripRef.current ? '일정을 다시 정리하고 있어요…' : '여행 일정을 만들고 있어요…',
        pending: true,
      }

      setMessages((prev) => [...prev, tempUser, typing])
      setIsReplying(true)

      const finish = (userMessage: ChatMessage, aiMessage: ChatMessage) =>
        setMessages((prev) =>
          prev
            .filter((m) => m.id !== typing.id)
            .map((m) => (m.id === tempUser.id ? userMessage : m))
            .concat(aiMessage),
        )

      if (!token) {
        finish(tempUser, {
          id: nextId('ai'),
          role: 'ai',
          text: '로그인이 필요해요. 다시 로그인한 뒤 이용해 주세요.',
          error: true,
        })
        setIsReplying(false)
        return
      }

      aiApi
        .chat(token, {
          tripId,
          text: trimmed,
          preferences: { courseCount: planner.courseCount, detailLevel: planner.detailLevel, ...style },
        })
        .then(({ tripId: savedTripId, userMessage, message, trip: nextTrip, summary }) => {
          /* 응답 도착 전에 다른 여행으로 옮겼으면 목록만 갱신 */
          const stillHere =
            (savedTripId !== null && activeTripIdRef.current === savedTripId) ||
            (tripId === null && activeTripIdRef.current === NEW_TRIP_ID)

          /* 범위 밖 요청이면 서버가 여행을 만들거나 바꾸지 않아 summary 가 null */
          if (summary) upsertSummary(summary)
          if (!stillHere) return

          if (savedTripId !== null) setActiveTripId(savedTripId)
          finish(userMessage, message)

          if (nextTrip) {
            setTrip(nextTrip)
            setSelectedDay(1)
            setDayFilter('all')
          }
        })
        .catch((err: unknown) => {
          finish(tempUser, {
            id: nextId('ai'),
            role: 'ai',
            text: errorText(err, 'AI 응답을 받지 못했어요. 잠시 후 다시 시도해 주세요.'),
            error: true,
          })
        })
        .finally(() => setIsReplying(false))
    },
    [isReplying, token, upsertSummary, planner, style],
  )

  /**
   * 코스 카드 선택.
   * 이미 만들어 둔 코스면 서버 저장본을 바로 불러오고, 처음 고르는 코스면 AI 에게 일정을 짜 달라고 요청한다.
   */
  const selectCourse = useCallback(
    (courseId: string) => {
      const current = tripRef.current
      const tripId = activeTripIdRef.current
      if (!current || current.courseId === courseId || isReplying || !token || tripId === NEW_TRIP_ID) return
      const course = current.courses.find((c) => c.id === courseId)
      if (!course) return

      /* 전환하는 동안 채팅 전송을 막아 일정이 엇갈려 저장되지 않게 한다 */
      setIsReplying(true)
      tripsApi
        .selectCourse(token, tripId, courseId)
        .then(({ trip: savedTrip, summary }) => {
          setIsReplying(false)
          if (!savedTrip) {
            if (activeTripIdRef.current === tripId) {
              sendMessage(`${course.badge} 코스(${course.name})로 일정을 짜 줘.`)
            }
            return
          }

          upsertSummary(summary)
          if (activeTripIdRef.current !== tripId) return
          setTrip(savedTrip)
          setSelectedDay(1)
          setDayFilter('all')
        })
        .catch((err: unknown) => {
          setIsReplying(false)
          showToast(errorText(err, '코스를 바꾸지 못했어요.'), 'danger')
        })
    },
    [isReplying, token, sendMessage, upsertSummary, showToast],
  )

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

  const recents = useMemo(() => summaries.filter((t) => !t.bookmarked), [summaries])
  const bookmarks = useMemo(() => summaries.filter((t) => t.bookmarked), [summaries])

  const value = useMemo<TripContextValue>(
    () => ({
      trip,
      recents,
      bookmarks,
      activeTripId,
      messages,
      isReplying,
      isLoadingList,
      isLoadingTrip,
      view,
      selectedDay,
      dayFilter,
      invitees,
      selectTrip,
      createTrip,
      toggleBookmark,
      deleteTrip,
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
      isLoadingList,
      isLoadingTrip,
      view,
      selectedDay,
      dayFilter,
      invitees,
      selectTrip,
      createTrip,
      toggleBookmark,
      deleteTrip,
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

/**
 * 열려 있는 여행이 반드시 존재하는 화면(타임라인/지도/동선 등)에서 사용.
 * 상위(PlannerPage)에서 trip 이 null 인 경우를 먼저 걸러내야 한다.
 */
export function useActiveTrip() {
  const ctx = useTrip()
  if (!ctx.trip) {
    throw new Error('useActiveTrip 는 열려 있는 여행이 있을 때만 사용할 수 있어요.')
  }
  return { ...ctx, trip: ctx.trip }
}
