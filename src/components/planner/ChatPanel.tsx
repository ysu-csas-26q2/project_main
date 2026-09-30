import { useEffect, useRef, useState } from 'react'
import { CourseCards } from './CourseCards'
import { useTrip } from '@/context/TripContext'
import type { ChatMessage } from '@/types'
import './ChatPanel.css'

const INTRO = '원하는 여행을 자연스럽게 말해 주세요. 일정의 일부만 바꿀 수도 있어요.'

function MessageBubble({ message }: { message: ChatMessage }) {
  const { trip, selectCourse } = useTrip()
  const isUser = message.role === 'user'

  /* 열려 있는 여행이 없으면 코스 카드는 보여줄 수 없다 */
  const courses = trip
    ? trip.courses.filter((c) => message.courseIds?.includes(c.id))
    : []

  return (
    <div className={`chat-msg ${isUser ? 'chat-msg--user' : 'chat-msg--ai'}`}>
      <div
        className={`chat-bubble ${message.pending ? 'is-pending' : ''} ${message.error ? 'is-error' : ''}`}
      >
        {message.text}
        {message.pending && (
          <span className="chat-typing" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
        )}
      </div>

      {trip && courses.length > 0 && (
        <div className="chat-msg__extra">
          <CourseCards
            compact
            courses={courses}
            selectedId={trip.courseId}
            onSelect={selectCourse}
          />
        </div>
      )}

      {message.confirmation && (
        <p className="chat-confirm">
          <span aria-hidden="true">✓</span> {message.confirmation}
        </p>
      )}

      {message.hint && (
        <p className="chat-hint">
          <span aria-hidden="true">💡</span> {message.hint}
        </p>
      )}
    </div>
  )
}

export interface ChatPanelProps {
  /** 지도 뷰에서는 본문이 좁아져 힌트 문구만 살짝 다르게 노출 */
  variant?: 'default' | 'map'
}

/** AI 여행 플래너 대화 패널 */
export function ChatPanel({ variant = 'default' }: ChatPanelProps) {
  const { messages, sendMessage, isReplying } = useTrip()
  const [draft, setDraft] = useState('')
  const [isComposing, setIsComposing] = useState(false)
  const scrollRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)

  /* 새 메시지가 오면 항상 마지막으로 스크롤 */
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages])

  const submit = () => {
    if (!draft.trim() || isReplying) return
    sendMessage(draft)
    setDraft('')
    inputRef.current?.focus()
  }

  return (
    <section className="chat" aria-label="AI 여행 플래너">
      <header className="chat__header">
        <h2 className="chat__title">AI 여행 플래너</h2>
        <button type="button" className="chat__edit" aria-label="대화 제목 수정">
          ✎
        </button>
      </header>

      <p className="chat__intro">{INTRO}</p>

      <div className="chat__scroll scroll-y" ref={scrollRef}>
        {messages.length === 0 ? (
          <div className="chat__empty">
            <p className="chat__empty-title">새 여행을 시작해 볼까요?</p>
            <p className="chat__empty-desc">
              예: “경주 1박 2일, 벚꽃 보며 천천히 걷는 코스 추천해 줘”
            </p>
          </div>
        ) : (
          messages.map((message) => <MessageBubble key={message.id} message={message} />)
        )}
      </div>

      <form
        className="chat__composer"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
      >
        <textarea
          ref={inputRef}
          className="chat__input"
          rows={1}
          value={draft}
          placeholder={
            variant === 'map'
              ? '여행을 수정해 보세요...'
              : '여행을 수정하거나 새로 요청해 보세요...'
          }
          onChange={(e) => setDraft(e.target.value)}
          onCompositionStart={() => setIsComposing(true)}
          onCompositionEnd={() => setIsComposing(false)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !isComposing) {
              e.preventDefault()
              submit()
            }
          }}
        />
        <button
          type="submit"
          className="chat__send"
          aria-label="메시지 보내기"
          disabled={!draft.trim() || isReplying}
        >
          ↑
        </button>
      </form>
    </section>
  )
}
