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
import { toAiTrip, toClientTrip, type ClientTrip } from './convert.js'
import { buildSystemPrompt } from './prompt.js'
import { structuredReplySchema, type AiStructuredReply } from './schema.js'

const MAX_MESSAGE_CHARS = 2000
/** 새 대화의 임시 제목 길이 (일정이 만들어지면 '부산 2박 3일' 식으로 바뀐다) */
const DRAFT_TITLE_CHARS = 40

interface ChatRequest {
  /** null 이면 새 여행(대화)을 만든다 */
  tripId: string | null
  text: string
}

/** 프론트로 내려보내는 응답 (src/lib/aiApi.ts 의 AiChatResponse 와 동일) */
interface ChatResponse {
  tripId: string
  userMessage: ChatMessage
  message: ChatMessage
  /** 일정이 새로 만들어졌거나 바뀌었을 때만 채워진다 */
  trip: ClientTrip | null
  /** 사이드바 갱신용 */
  summary: TripSummary
}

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

  return { tripId, text: text.slice(0, MAX_MESSAGE_CHARS) }
}

/** 구조화 출력 텍스트 블록을 파싱하고 최소한의 형태 검증을 한다. */
function parseStructuredReply(text: string): AiStructuredReply {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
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

  return {
    reply: r.reply,
    hint: r.hint ?? null,
    confirmation: r.confirmation ?? null,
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

let client: Anthropic | null = null
function getClient(): Anthropic {
  if (!env.ai.apiKey) {
    throw new HttpError(503, 'AI_UNAVAILABLE', 'AI 기능이 아직 설정되지 않았어요. 관리자에게 문의해 주세요.')
  }
  client ??= new Anthropic({ apiKey: env.ai.apiKey })
  return client
}

async function askClaude(
  anthropic: Anthropic,
  currentTrip: ClientTrip | null,
  history: { role: 'user' | 'ai'; text: string }[],
): Promise<AiStructuredReply> {
  let response: Anthropic.Message
  try {
    response = await anthropic.messages.create({
      model: env.ai.model,
      max_tokens: env.ai.maxOutputTokens,
      system: buildSystemPrompt(currentTrip ? toAiTrip(currentTrip) : null, new Date()),
      messages: toAnthropicMessages(history),
      output_config: {
        format: { type: 'json_schema', schema: structuredReplySchema },
      },
    })
  } catch (err) {
    if (err instanceof Anthropic.APIError) {
      console.error('[ai] Anthropic API error', err.status, err.message)
      if (err.status === 401) {
        throw new HttpError(503, 'AI_UNAVAILABLE', 'AI 서비스 인증에 실패했어요. 관리자에게 문의해 주세요.')
      }
      if (err.status === 429 || err.status === 529) {
        throw new HttpError(503, 'AI_BUSY', 'AI 서비스가 혼잡해요. 잠시 후 다시 시도해 주세요.')
      }
      throw new HttpError(502, 'AI_ERROR', 'AI 응답을 받지 못했어요. 잠시 후 다시 시도해 주세요.')
    }
    throw err
  }

  if (response.stop_reason === 'max_tokens') {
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
 * POST /api/ai/chat
 * body: { tripId: string | null, text: string }
 * → { tripId, userMessage, message, trip: Trip | null, summary }
 *
 * 대화 이력과 현재 일정은 DB 에서 읽고, 사용자 메시지·AI 응답·바뀐 일정을 모두 저장한다.
 */
aiRouter.post('/chat', requireAuth, async (req, res, next) => {
  try {
    const input = parseChatRequest(req.body)
    const userId = req.userId!

    /* 1. 여행(대화) 행 확보 — AI 를 쓸 수 없으면 새 행을 만들지 않는다 */
    let row = input.tripId ? await findTrip(userId, input.tripId) : undefined
    if (input.tripId && !row) {
      throw new HttpError(404, 'TRIP_NOT_FOUND', '여행을 찾을 수 없어요.')
    }
    const anthropic = getClient()
    row ??= await createTrip(userId, input.text.slice(0, DRAFT_TITLE_CHARS))

    const currentTrip = tripDataOf(row)

    /* 2. 사용자 메시지 저장 (AI 가 실패해도 무엇을 물었는지는 남긴다) */
    const userMessage = await insertMessage(row.id, { role: 'user', text: input.text })

    /* 3. 최근 이력으로 Claude 호출 */
    const history = (await recentMessages(row.id)).map((m) => ({ role: m.role, text: m.text }))
    const structured = await askClaude(anthropic, currentTrip, history)

    /* 4. 결과 저장 */
    const trip = structured.trip ? toClientTrip(structured.trip, row.id) : null
    const isNewPlan = trip !== null && currentTrip === null

    const message = await insertMessage(row.id, {
      role: 'ai',
      text: structured.reply,
      hint: structured.hint ?? undefined,
      confirmation: structured.confirmation ?? undefined,
      /* 새 일정이 만들어졌을 때만 코스 카드를 채팅에 붙인다 */
      courseIds: isNewPlan && trip ? trip.courses.map((c) => c.id) : undefined,
    })

    if (trip) await savePlan(row.id, trip)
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
