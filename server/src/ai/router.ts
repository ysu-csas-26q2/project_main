import { randomUUID } from 'node:crypto'
import Anthropic from '@anthropic-ai/sdk'
import { Router } from 'express'
import { requireAuth } from '../auth.js'
import { env } from '../env.js'
import { HttpError } from '../errors.js'
import {
  createTrip,
  findTrip,
  insertMessage,
  recentMessages,
  toSummary,
  touchTrip,
  tripDataOf,
  savePlan,
  type ChatMessage,
  type TripSummary,
} from '../trips/repo.js'
import { geocodePlaces } from '../maps/geocode.js'
import { findDeparture, type DepartureSettings } from '../settings/repo.js'
import { aiLimiter } from '../rateLimit.js'
import { checkAiConfig, getClient, toHttpError } from './client.js'
import { toAiTrip, toClientTrip, type ClientTrip } from './convert.js'
import { buildSystemPrompt, defaultPlannerPreferences, type PlannerPreferences } from './prompt.js'
import { structuredReplySchema, type AiIntent, type AiStructuredReply } from './schema.js'

const MAX_MESSAGE_CHARS = 2000
/** 새 대화의 임시 제목 길이 (일정이 만들어지면 '부산 2박 3일' 식으로 바뀐다) */
const DRAFT_TITLE_CHARS = 40

interface ChatRequest {
  /** null 이면 새 여행(대화)을 만든다 */
  tripId: string | null
  text: string
  /** 설정 · AI 플래너 응답 + 여행 스타일 및 예산. 빠졌거나 값이 이상하면 기본값 */
  preferences: PlannerPreferences
}

/** 프론트로 내려보내는 응답 (src/lib/aiApi.ts 의 AiChatResponse 와 동일) */
interface ChatResponse {
  /** 범위 밖 요청이라 새 여행을 만들지 않았으면 null */
  tripId: string | null
  userMessage: ChatMessage
  message: ChatMessage
  /** 일정이 새로 만들어졌거나 바뀌었을 때만 채워진다 */
  trip: ClientTrip | null
  /** 사이드바 갱신용. 여행 행이 없거나 바뀌지 않았으면 null */
  summary: TripSummary | null
}

/**
 * 범위 밖 요청에 대한 고정 답변. 모델이 거절하면서 내용을 슬쩍 섞어 답하는 경우를 막기 위해
 * 모델의 reply 대신 이 문구를 쓴다.
 */
const REFUSAL_REPLY: Record<Exclude<AiIntent, 'travel'>, { text: string; hint: string }> = {
  off_topic: {
    text: '저는 국내 여행 일정만 도와드릴 수 있어요. 가 보고 싶은 국내 여행지가 있으신가요?',
    hint: '“경주 1박 2일 벚꽃 여행 추천해 줘” 처럼 목적지와 기간을 알려 주세요.',
  },
  overseas: {
    text: '죄송해요, 해외 여행은 지원하지 않아요. 저는 국내 여행 일정만 도와드릴 수 있어요.',
    hint: '“제주도 2박 3일 일정 짜 줘” 처럼 국내 여행지를 알려 주세요.',
  },
}

const INTENTS: readonly AiIntent[] = ['travel', 'off_topic', 'overseas']

function parseChatRequest(body: unknown): ChatRequest {
  const raw = (body ?? {}) as Record<string, unknown>

  const text = typeof raw.text === 'string' ? raw.text.trim() : ''
  if (!text) throw new HttpError(400, 'VALIDATION', '메시지를 입력해 주세요.')

  const tripId =
    raw.tripId === null || raw.tripId === undefined
      ? null
      : typeof raw.tripId === 'string' && raw.tripId
        ? raw.tripId
        : undefined
  if (tripId === undefined) throw new HttpError(400, 'VALIDATION', 'tripId 형식이 올바르지 않아요.')

  return { tripId, text: text.slice(0, MAX_MESSAGE_CHARS), preferences: parsePreferences(raw.preferences) }
}

const COURSE_COUNTS: readonly PlannerPreferences['courseCount'][] = [1, 3, 5]
const DETAIL_LEVELS: readonly PlannerPreferences['detailLevel'][] = ['brief', 'normal', 'detailed']

const TRAVEL_STYLES: readonly PlannerPreferences['styles'][number][] = ['food', 'nature', 'culture', 'rest']
const PACES: readonly PlannerPreferences['pace'][] = ['relaxed', 'normal', 'packed']
/** 1인 하루 예산 허용 상한(원). 설정 화면 슬라이더(3만~40만)보다 넉넉하게 둔다 */
const DAILY_BUDGET_LIMIT = 10_000_000

const isBudgetAmount = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= DAILY_BUDGET_LIMIT

/** 설정값은 부가 옵션이라 잘못 와도 400 대신 기본값(제약 없음)으로 대체한다. */
function parsePreferences(value: unknown): PlannerPreferences {
  const raw = (value ?? {}) as Record<string, unknown>
  const courseCount = COURSE_COUNTS.find((n) => n === raw.courseCount)
  const detailLevel = DETAIL_LEVELS.find((d) => d === raw.detailLevel)
  const rawStyles: unknown[] = Array.isArray(raw.styles) ? raw.styles : []
  const pace = PACES.find((p) => p === raw.pace)
  const { budgetMin, budgetMax } = raw
  return {
    courseCount: courseCount ?? defaultPlannerPreferences.courseCount,
    detailLevel: detailLevel ?? defaultPlannerPreferences.detailLevel,
    styles: TRAVEL_STYLES.filter((s) => rawStyles.includes(s)),
    pace: pace ?? defaultPlannerPreferences.pace,
    dailyBudget:
      isBudgetAmount(budgetMin) && isBudgetAmount(budgetMax) && budgetMin <= budgetMax
        ? { min: budgetMin, max: budgetMax }
        : null,
  }
}

/** ```json ... ``` 코드펜스나 앞뒤 설명이 붙어 있어도 첫 JSON 객체만 뽑아낸다 (폴백 경로용). */
function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)
  if (fenced?.[1]) return fenced[1].trim()
  const start = text.indexOf('{')
  const end = text.lastIndexOf('}')
  return start >= 0 && end > start ? text.slice(start, end + 1) : text.trim()
}

/** 구조화 출력 텍스트 블록을 파싱하고 최소한의 형태 검증을 한다. */
function parseStructuredReply(text: string): AiStructuredReply {
  let parsed: unknown
  try {
    parsed = JSON.parse(extractJson(text))
  } catch {
    throw new HttpError(502, 'AI_BAD_RESPONSE', 'AI 응답을 해석하지 못했어요. 다시 시도해 주세요.')
  }

  const r = (parsed ?? {}) as Partial<AiStructuredReply>
  if (typeof r.reply !== 'string' || (r.tripAction !== 'none' && r.tripAction !== 'replace')) {
    throw new HttpError(502, 'AI_BAD_RESPONSE', 'AI 응답 형식이 올바르지 않아요. 다시 시도해 주세요.')
  }
  if (r.tripAction === 'replace' && (!r.trip || !Array.isArray(r.trip.days) || r.trip.days.length === 0)) {
    throw new HttpError(502, 'AI_BAD_RESPONSE', 'AI 가 일정을 완성하지 못했어요. 다시 시도해 주세요.')
  }

  const optionalText = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
  /* 알 수 없는 값이면 정상 요청으로 본다 (프롬프트 규칙이 1차로 거절을 맡는다) */
  const intent = INTENTS.find((i) => i === r.intent) ?? 'travel'

  if (intent !== 'travel') {
    return { intent, reply: r.reply, hint: '', confirmation: '', tripAction: 'none', trip: null }
  }

  return {
    intent,
    reply: r.reply,
    hint: optionalText(r.hint),
    confirmation: optionalText(r.confirmation),
    tripAction: r.tripAction,
    trip: r.tripAction === 'replace' ? r.trip! : null,
  }
}

/**
 * DB 이력을 Anthropic 메시지 배열로. 이전 요청이 실패해 user 메시지가 연속으로 남았을 수 있으므로
 * 같은 role 이 이어지면 하나로 합친다.
 */
function toAnthropicMessages(
  history: { role: 'user' | 'ai'; text: string }[],
): Anthropic.MessageParam[] {
  const out: Anthropic.MessageParam[] = []
  for (const m of history) {
    const role = m.role === 'user' ? 'user' : 'assistant'
    const last = out[out.length - 1]
    if (last && last.role === role && typeof last.content === 'string') {
      last.content = `${last.content}\n\n${m.text}`
    } else {
      out.push({ role, content: m.text })
    }
  }
  /* 첫 메시지는 user 여야 한다 */
  while (out.length && out[0]!.role !== 'user') out.shift()
  return out
}

/**
 * 구조화 출력(output_config)을 쓸 수 없어 400 이 난 경우인지.
 *  - 모델/계정이 기능을 지원하지 않음
 *  - 스키마가 커서 문법 컴파일이 거부됨 ("The compiled grammar is too large")
 * 이때는 프롬프트로 JSON 형식을 지시하는 폴백으로 다시 시도한다.
 */
function isStructuredOutputRejected(err: unknown): boolean {
  if (!(err instanceof Anthropic.APIError) || err.status !== 400) return false
  const text = JSON.stringify(err.error ?? err.message).toLowerCase()
  return /output_config|output_format|json_schema|structured|grammar|strict tool/.test(text)
}

/**
 * 한 번 거부되면 같은 프로세스에서는 바로 폴백을 쓴다 (매 요청마다 실패 호출을 반복하지 않도록).
 * 환경 변수 ANTHROPIC_STRUCTURED_OUTPUT=off 로 처음부터 끌 수도 있다.
 */
let structuredOutputEnabled = process.env.ANTHROPIC_STRUCTURED_OUTPUT !== 'off'

/** 구조화 출력을 못 쓸 때 시스템 프롬프트에 덧붙이는 JSON 지시 */
const jsonFallbackInstruction = () =>
  `\n\n## 출력 형식 (중요)\n다른 설명 없이 아래 JSON Schema 를 만족하는 JSON 객체 하나만 출력하세요. 코드펜스(\`\`\`)도 쓰지 마세요. 값이 없는 문자열 필드는 빈 문자열 "", 없는 숫자 필드는 0, tripAction 이 "none" 이면 trip 은 null 로 둡니다.\n${JSON.stringify(structuredReplySchema)}`

async function askClaude(
  anthropic: Anthropic,
  currentTrip: ClientTrip | null,
  history: { role: 'user' | 'ai'; text: string }[],
  departure: DepartureSettings | null,
  preferences: PlannerPreferences,
): Promise<AiStructuredReply> {
  const system = buildSystemPrompt(currentTrip ? toAiTrip(currentTrip) : null, new Date(), departure, preferences)
  const messages = toAnthropicMessages(history)

  /*
   * 스트리밍으로 받아 finalMessage() 로 합친다. 비스트리밍은 max_tokens 가 크면
   * SDK 가 HTTP 타임아웃을 우려해 요청을 거부하므로, 긴 일정 JSON 을 받으려면 스트리밍이 필요하다.
   * effort 는 지정했을 때만 보낸다 (모델 기본값 사용).
   */
  const effort = env.ai.effort ? { effort: env.ai.effort } : {}

  const createWithFallback = () =>
    anthropic.messages
      .stream({
        model: env.ai.model,
        max_tokens: env.ai.maxOutputTokens,
        system: system + jsonFallbackInstruction(),
        messages,
        ...(env.ai.effort ? { output_config: effort } : {}),
      })
      .finalMessage()

  let response: Anthropic.Message
  try {
    if (!structuredOutputEnabled) {
      response = await createWithFallback()
    } else {
      try {
        response = await anthropic.messages
          .stream({
            model: env.ai.model,
            max_tokens: env.ai.maxOutputTokens,
            system,
            messages,
            output_config: {
              ...effort,
              format: { type: 'json_schema', schema: structuredReplySchema },
            },
          })
          .finalMessage()
      } catch (err) {
        if (!isStructuredOutputRejected(err)) throw err
        structuredOutputEnabled = false
        console.warn(
          '[ai] 구조화 출력이 거부되어 프롬프트 JSON 방식으로 전환합니다:',
          err instanceof Anthropic.APIError ? err.message : err,
        )
        response = await createWithFallback()
      }
    }
  } catch (err) {
    if (err instanceof Anthropic.APIError) throw toHttpError(err)
    throw err
  }

  if (response.stop_reason === 'max_tokens') {
    /* thinking 토큰도 max_tokens 에 포함된다 → 한도를 올리거나 ANTHROPIC_EFFORT 를 낮춘다 */
    console.warn(
      `[ai] max_tokens(${env.ai.maxOutputTokens}) 에 도달해 응답이 잘렸어요 (model=${env.ai.model}, output_tokens=${response.usage.output_tokens}). ANTHROPIC_MAX_TOKENS 를 올리거나 ANTHROPIC_EFFORT 를 낮추세요.`,
    )
    throw new HttpError(502, 'AI_TRUNCATED', '일정이 너무 길어 완성하지 못했어요. 기간을 줄여서 다시 요청해 주세요.')
  }

  const text = response.content
    .filter((block): block is Anthropic.TextBlock => block.type === 'text')
    .map((block) => block.text)
    .join('')

  return parseStructuredReply(text)
}

export const aiRouter = Router()

/**
 * 공개 엔드포인트라 매 요청마다 Anthropic 을 호출하지 않도록 결과를 잠시 캐시한다.
 * 모델명·오류 원인 같은 내부 정보는 응답에 넣지 않고 서버 로그로만 남긴다.
 */
const HEALTH_TTL_MS = 60_000
let healthCache: { at: number; ok: boolean; configured: boolean } | null = null

/** GET /api/ai/health → { ok, configured }  (키·모델이 실제로 쓸 수 있는지 확인. 상세 원인은 서버 로그) */
aiRouter.get('/health', async (_req, res, next) => {
  try {
    if (!healthCache || Date.now() - healthCache.at > HEALTH_TTL_MS) {
      const health = await checkAiConfig()
      if (!health.ok) console.warn(`[ai] health 실패 (model=${health.model}): ${health.error}`)
      healthCache = { at: Date.now(), ok: health.ok, configured: health.configured }
    }
    const { ok, configured } = healthCache
    res.status(ok ? 200 : 503).json({ ok, configured })
  } catch (err) {
    next(err)
  }
})

/**
 * POST /api/ai/chat
 * body: { tripId: string | null, text: string,
 *         preferences?: { courseCount, detailLevel, styles, pace, budgetMin, budgetMax } }
 * → { tripId, userMessage, message, trip: Trip | null, summary }
 *
 * 대화 이력과 현재 일정은 DB 에서 읽고, 사용자 메시지·AI 응답·바뀐 일정을 모두 저장한다.
 * 국내 여행과 관계없는 요청(off_topic · overseas)은 고정 문구로 거절하고 아무것도 저장하지 않는다
 * (새 대화면 여행 행도 만들지 않으므로 tripId · summary 가 null).
 */
aiRouter.post('/chat', requireAuth, aiLimiter, async (req, res, next) => {
  try {
    const input = parseChatRequest(req.body)
    const userId = req.userId!

    /* 1. 기존 여행이면 소유자 확인. 새 여행 행은 AI 가 여행 요청으로 판단한 뒤에 만든다 */
    const existing = input.tripId ? await findTrip(userId, input.tripId) : undefined
    if (input.tripId && !existing) {
      throw new HttpError(404, 'TRIP_NOT_FOUND', '여행을 찾을 수 없어요.')
    }
    const anthropic = getClient()
    const currentTrip = existing ? tripDataOf(existing) : null

    /* 2. 최근 이력 + 이번 메시지 + 사용자 기본 출발지 + 플래너·여행 스타일 설정으로 Claude 호출 */
    const [recent, departure] = await Promise.all([
      existing ? recentMessages(existing.id) : Promise.resolve([]),
      findDeparture(userId),
    ])
    const history = [
      ...recent.map((m) => ({ role: m.role, text: m.text })),
      { role: 'user' as const, text: input.text },
    ]

    let structured: AiStructuredReply
    try {
      structured = await askClaude(anthropic, currentTrip, history, departure, input.preferences)
    } catch (err) {
      /* 기존 대화에서 AI 가 실패하면 무엇을 물었는지는 남긴다 (새 대화면 아무것도 만들지 않는다) */
      if (existing) {
        await insertMessage(existing.id, { role: 'user', text: input.text }).catch(() => undefined)
      }
      throw err
    }

    /* 3. 범위 밖 요청 — 고정 문구로 거절, DB 에는 아무것도 남기지 않는다 (이력에도 섞이지 않음) */
    if (structured.intent !== 'travel') {
      console.info(`[ai] 범위 밖 요청 거절 (intent=${structured.intent}, user=${userId})`)
      const refusal = REFUSAL_REPLY[structured.intent]
      const payload: ChatResponse = {
        tripId: existing?.id ?? null,
        userMessage: { id: randomUUID(), role: 'user', text: input.text },
        message: { id: randomUUID(), role: 'ai', text: refusal.text, hint: refusal.hint },
        trip: null,
        summary: null,
      }
      res.json(payload)
      return
    }

    /* 4. 여행 요청 — 새 대화면 이제 여행 행을 만들고 사용자 메시지를 저장한다 */
    const row = existing ?? (await createTrip(userId, input.text.slice(0, DRAFT_TITLE_CHARS)))
    const userMessage = await insertMessage(row.id, { role: 'user', text: input.text })

    /* 5. 장소 좌표 보정 (Google Places/Geocoding) 후 저장 — 키가 없으면 AI 추정값 유지 */
    let trip = structured.trip ? toClientTrip(structured.trip, row.id) : null
    if (trip) {
      trip = {
        ...trip,
        places: await geocodePlaces(trip.places, trip.destination, currentTrip?.places ?? []),
      }
    }
    const isNewPlan = trip !== null && currentTrip === null

    const message = await insertMessage(row.id, {
      role: 'ai',
      text: structured.reply,
      hint: structured.hint || undefined,
      confirmation: structured.confirmation || undefined,
      /* 새 일정이 만들어졌을 때만 코스 카드를 채팅에 붙인다 */
      courseIds: isNewPlan && trip ? trip.courses.map((c) => c.id) : undefined,
    })

    if (trip) await savePlan(row, trip)
    else await touchTrip(row.id)

    const updated = (await findTrip(userId, row.id)) ?? row

    const payload: ChatResponse = {
      tripId: row.id,
      userMessage,
      message,
      trip,
      summary: toSummary(updated),
    }
    res.json(payload)
  } catch (err) {
    next(err)
  }
})
