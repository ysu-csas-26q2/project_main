import 'dotenv/config'

function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`환경 변수 ${name} 이(가) 설정되지 않았어요. server/.env.example 을 참고해 server/.env 를 만들어 주세요.`)
  }
  return value
}

/** JWT 서명 키. 예시값이나 짧은 값으로는 토큰을 위조당할 수 있으므로 기동을 막는다. */
function jwtSecret(): string {
  const secret = required('JWT_SECRET')
  if (secret === 'change-me' || secret.length < 32) {
    throw new Error('JWT_SECRET 이 너무 짧거나 예시값이에요. `openssl rand -hex 32` 로 만든 32자 이상의 값을 넣어 주세요.')
  }
  return secret
}

/**
 * Nginx 등 리버스 프록시 뒤에 둘 때 X-Forwarded-For 를 믿을 프록시 홉 수.
 * 설정하지 않으면 rate limit 이 모든 사용자를 프록시 IP 하나로 보거나, 반대로 헤더 위조에 속는다.
 */
function trustProxy(): number | false {
  const v = process.env.TRUST_PROXY?.trim()
  if (!v || v === '0' || v.toLowerCase() === 'false') return false
  const n = Number(v)
  if (Number.isInteger(n) && n > 0) return n
  console.warn(`[env] TRUST_PROXY=${v} 는 알 수 없는 값이라 무시해요. (프록시 홉 수, 예: 1)`)
  return false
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
  trustProxy: trustProxy(),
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
    secret: jwtSecret(),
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
