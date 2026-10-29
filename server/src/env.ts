import 'dotenv/config'

function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`환경 변수 ${name} 이(가) 설정되지 않았어요. server/.env.example 을 참고해 server/.env 를 만들어 주세요.`)
  }
  return value
}

const EFFORT_LEVELS = ['low', 'medium', 'high', 'xhigh', 'max'] as const
type Effort = (typeof EFFORT_LEVELS)[number]

/** 비었거나 알 수 없는 값이면 undefined (모델 기본값 사용) */
function parseEffort(value: string | undefined): Effort | undefined {
  const v = value?.trim().toLowerCase()
  if (!v) return undefined
  if ((EFFORT_LEVELS as readonly string[]).includes(v)) return v as Effort
  console.warn(`[env] ANTHROPIC_EFFORT=${value} 는 알 수 없는 값이라 무시해요. (${EFFORT_LEVELS.join(' | ')})`)
  return undefined
}

export const env = {
  port: Number(process.env.PORT ?? 4000),
  corsOrigins: (process.env.CORS_ORIGIN ?? 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  db: {
    host: required('DB_HOST'),
    port: Number(process.env.DB_PORT ?? 3306),
    user: required('DB_USER'),
    password: required('DB_PASSWORD'),
    database: required('DB_NAME'),
  },
  jwt: {
    secret: required('JWT_SECRET'),
    expiresIn: process.env.JWT_EXPIRES_IN ?? '7d',
  },
  ai: {
    /** 비어 있으면 서버는 기동되지만 /api/ai/* 는 503 을 돌려준다. */
    apiKey: process.env.ANTHROPIC_API_KEY ?? '',
    model: process.env.ANTHROPIC_MODEL ?? 'claude-sonnet-5',
    /**
     * 일정 JSON 이 크고, thinking 토큰도 이 한도에 포함되므로 여유 있게 잡는다.
     * 스트리밍으로 받기 때문에 큰 값(최대 128000)도 HTTP 타임아웃 걱정 없이 쓸 수 있다.
     */
    maxOutputTokens: Number(process.env.ANTHROPIC_MAX_TOKENS ?? 32000),
    /**
     * 선택: 생각(thinking)의 깊이. low | medium | high | xhigh | max.
     * 비우면 모델 기본값(Haiku 5.5 는 medium). 낮출수록 토큰·응답 시간이 줄어든다.
     */
    effort: parseEffort(process.env.ANTHROPIC_EFFORT),
    /** Claude 호출 1회 상한(ms). 앞단 Nginx proxy_read_timeout 보다 짧게 둔다. */
    timeoutMs: Number(process.env.ANTHROPIC_TIMEOUT_MS ?? 150_000),
  },
  maps: {
    /**
     * 서버용 Google Maps Platform 키 (Places API (New) · Geocoding API).
     * 비어 있으면 Geocoding 보정을 건너뛰고 AI 가 추정한 좌표를 그대로 쓴다.
     */
    apiKey: process.env.GOOGLE_MAPS_API_KEY ?? '',
    /** 장소 1건 보정 요청 상한(ms) */
    timeoutMs: Number(process.env.GOOGLE_MAPS_TIMEOUT_MS ?? 5_000),
  },
}
