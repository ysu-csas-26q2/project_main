import Anthropic, { APIError } from '@anthropic-ai/sdk'
import { env } from '../env.js'
import { HttpError } from '../errors.js'

let client: Anthropic | null = null

export function getClient(): Anthropic {
  if (!env.ai.apiKey) {
    throw new HttpError(503, 'AI_UNAVAILABLE', 'AI 기능이 아직 설정되지 않았어요. 관리자에게 문의해 주세요.')
  }
  client ??= new Anthropic({
    apiKey: env.ai.apiKey,
    timeout: env.ai.timeoutMs,
    /* 기본값(2회)이면 일정 생성 요청이 몇 분까지 늘어질 수 있다. 재시도는 1회만. */
    maxRetries: 1,
  })
  return client
}

/** Anthropic 에러 본문에서 사람이 읽을 메시지를 꺼낸다. */
export function describeApiError(err: APIError): { status: number | undefined; message: string } {
  const body = err.error as { error?: { type?: string; message?: string } } | undefined
  const message = body?.error?.message ?? err.message
  return { status: err.status, message }
}

/**
 * Anthropic 에러 → 클라이언트에 보여줄 HttpError.
 * 원인 파악이 되도록 400/403 은 Anthropic 이 준 메시지를 함께 내려준다.
 */
export function toHttpError(err: APIError): HttpError {
  const { status, message } = describeApiError(err)
  console.error(`[ai] Anthropic API error ${status ?? '?'} (model=${env.ai.model}): ${message}`)

  if (err instanceof Anthropic.APIConnectionTimeoutError) {
    return new HttpError(
      504,
      'AI_TIMEOUT',
      `AI 응답이 ${Math.round(env.ai.timeoutMs / 1000)}초 안에 오지 않았어요. 일정 기간을 줄이거나 잠시 후 다시 시도해 주세요.`,
    )
  }

  switch (status) {
    case 401:
      return new HttpError(503, 'AI_UNAVAILABLE', 'AI 서비스 인증에 실패했어요. ANTHROPIC_API_KEY 를 확인해 주세요.')
    case 403:
      return new HttpError(503, 'AI_FORBIDDEN', `AI 서비스 접근이 거부됐어요: ${message}`)
    case 404:
      return new HttpError(
        503,
        'AI_MODEL_NOT_FOUND',
        `설정된 AI 모델(${env.ai.model})을 사용할 수 없어요. ANTHROPIC_MODEL 을 확인해 주세요.`,
      )
    case 400:
      return new HttpError(502, 'AI_BAD_REQUEST', `AI 요청이 거부됐어요: ${message}`)
    case 429:
    case 529:
      return new HttpError(503, 'AI_BUSY', 'AI 서비스가 혼잡해요. 잠시 후 다시 시도해 주세요.')
    default:
      return new HttpError(
        502,
        'AI_ERROR',
        `AI 응답을 받지 못했어요 (${status ?? '네트워크'}). 잠시 후 다시 시도해 주세요.`,
      )
  }
}

export interface AiHealth {
  ok: boolean
  configured: boolean
  model: string
  error?: string
}

/**
 * 키와 모델이 실제로 쓸 수 있는지 확인한다 (토큰 소모 없음).
 * 기동 시 로그와 GET /api/ai/health 에서 사용.
 */
export async function checkAiConfig(): Promise<AiHealth> {
  if (!env.ai.apiKey) {
    return {
      ok: false,
      configured: false,
      model: env.ai.model,
      error: 'ANTHROPIC_API_KEY 가 설정되지 않았어요.',
    }
  }
  try {
    await getClient().models.retrieve(env.ai.model)
    return { ok: true, configured: true, model: env.ai.model }
  } catch (err) {
    let error: string
    if (err instanceof APIError) {
      const { status, message } = describeApiError(err)
      error = `${status ?? '?'} ${message}`
    } else {
      error = err instanceof Error ? err.message : String(err)
    }
    return { ok: false, configured: true, model: env.ai.model, error }
  }
}
