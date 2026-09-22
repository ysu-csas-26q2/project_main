import type { ChatMessage, Trip } from '@/types'

let seq = 0
export const nextId = (prefix: string) => `${prefix}-${Date.now()}-${seq++}`

export interface AiReply {
  message: ChatMessage
  /** 답변과 함께 여행 데이터에 적용할 변경 (없으면 일정 유지) */
  apply?: (trip: Trip) => Trip
}

interface Rule {
  match: RegExp
  build: (input: string, trip: Trip) => AiReply
}

const DAY_WORD: Record<string, number> = {
  첫: 1,
  '1': 1,
  '2': 2,
  '3': 3,
  '4': 4,
  '5': 5,
  '6': 6,
  '7': 7,
}

/** "2일차", "둘째날" 같은 표현에서 Day 번호를 뽑는다. */
function parseDay(input: string): number | null {
  const m = input.match(/(\d)\s*일\s*차/) ?? input.match(/(\d)\s*일째/)
  if (m?.[1]) return DAY_WORD[m[1]] ?? null
  if (/첫\s*째?\s*날/.test(input)) return 1
  if (/둘\s*째\s*날/.test(input)) return 2
  if (/셋\s*째\s*날/.test(input)) return 3
  return null
}

const aiMessage = (
  text: string,
  extra: Partial<ChatMessage> = {},
): ChatMessage => ({
  id: nextId('ai'),
  role: 'ai',
  text,
  ...extra,
})

/**
 * 규칙 기반 AI 플래너 목업.
 * 실제 API 를 붙일 때는 이 파일의 `generateReply` 만 교체하면 된다.
 */
const rules: Rule[] = [
  {
    // 코스 선택 (A코스로 해줘)
    match: /([ABCabc])\s*코스/,
    build: (input, trip) => {
      const badge = (input.match(/([ABCabc])\s*코스/)?.[1] ?? 'A').toUpperCase()
      const course = trip.courses.find((c) => c.badge === badge) ?? trip.courses[0]
      return {
        message: aiMessage(
          `${course.badge} · ${course.name} 코스로 일정을 정리했어요. ${course.highlights.join(' · ')} 중심으로 동선을 다시 이었어요.`,
          { confirmation: `${course.badge} · ${course.name} 코스 적용 완료` },
        ),
        apply: (t) => ({ ...t, courseId: course.id, title: course.tagline }),
      }
    },
  },
  {
    // 숙소 추천
    match: /숙소|호텔|호스텔|게스트하우스/,
    build: () => ({
      message: aiMessage(
        '해운대 해변에서 도보 5~10분 거리의 숙소 3곳을 추려봤어요. 모두 엘리베이터가 있고 저층 객실을 요청할 수 있어요.',
        { hint: '가격대나 조식 여부를 알려주시면 더 좁혀드릴게요.' },
      ),
    }),
  },
  {
    // 특정 일자의 식사/일정 변경
    match: /바꿔|변경|수정|빼|대신/,
    build: (input, trip) => {
      const day = parseDay(input) ?? 1
      const meal = /저녁|디너/.test(input)
        ? '저녁'
        : /점심/.test(input)
          ? '점심'
          : /아침|조식/.test(input)
            ? '아침'
            : null
      const target = meal ? `${day}일차 ${meal}` : `${day}일차 일정`
      const dayExists = trip.days.some((d) => d.day === day)
      if (!dayExists) {
        return {
          message: aiMessage(
            `이 여행은 ${trip.days.length}일 일정이에요. Day 1 ~ Day ${trip.days.length} 중에서 알려주시면 바로 바꿔드릴게요.`,
          ),
        }
      }
      return {
        message: aiMessage(
          `${target}을 요청에 맞춰 조정했어요. 앞뒤 이동 시간도 자연스럽게 다시 계산했어요.`,
          { confirmation: `${target} 수정 완료` },
        ),
        apply: (t) => ({
          ...t,
          days: t.days.map((d) =>
            d.day !== day
              ? d
              : {
                  ...d,
                  activities: d.activities.map((a) => {
                    const matchesMeal =
                      (meal === '점심' && a.kind === 'lunch') ||
                      (meal === '저녁' && a.kind === 'dinner')
                    if (!matchesMeal) return a
                    return {
                      ...a,
                      description: `요청을 반영해 조정했어요 · "${input.trim()}"`,
                    }
                  }),
                },
          ),
        }),
      }
    },
  },
  {
    // 예산 문의
    match: /예산|비용|얼마|가격/,
    build: (_input, trip) => {
      const total = trip.budget.reduce((sum, line) => sum + line.amount, 0)
      return {
        message: aiMessage(
          `현재 일정 기준 ${trip.travelerCount}인 총 예상 예산은 ${total.toLocaleString('ko-KR')}원이에요. 숙박을 한 단계 낮추면 약 6만 원을 아낄 수 있어요.`,
        ),
      }
    },
  },
  {
    // 날씨
    match: /날씨|기온|비\s|우산/,
    build: () => ({
      message: aiMessage(
        '출발일 부산은 14~19℃, 바람이 조금 강해요. 얇은 겉옷과 스카프를 챙기시면 좋아요.',
      ),
    }),
  },
  {
    // 새 여행 요청
    match: /(\d)\s*박\s*(\d)\s*일|당일치기|여행\s*(추천|만들)/,
    build: () => ({
      message: aiMessage(
        '요청을 반영해 코스 후보를 준비했어요. 마음에 드는 코스를 고르면 타임라인에 바로 반영해 드릴게요.',
        {
          courseIds: ['course-a', 'course-b', 'course-c'],
          hint: '“2일차 저녁만 조용한 식당으로 바꿔줘” 처럼 일부만 수정할 수도 있어요.',
        },
      ),
    }),
  },
]

export function generateReply(input: string, trip: Trip): AiReply {
  const rule = rules.find((r) => r.match.test(input))
  if (rule) return rule.build(input, trip)

  return {
    message: aiMessage(
      '좋아요, 반영해 볼게요. 어떤 부분을 조정할지 조금만 더 알려주시면 일정에 바로 적용해 드릴게요.',
      { hint: '예: “2일차 저녁은 조용한 식당으로”, “이동 시간을 더 줄여줘”' },
    ),
  }
}
