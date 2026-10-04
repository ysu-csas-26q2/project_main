import 'dotenv/config'

function required(name: string): string {
  const value = process.env[name]
  if (!value) {
    throw new Error(`환경 변수 ${name} 이(가) 설정되지 않았어요. server/.env.example 을 참고해 server/.env 를 만들어 주세요.`)
  }
  return value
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
    /** 일정 JSON 이 크기 때문에 여유 있게 잡는다. */
    maxOutputTokens: Number(process.env.ANTHROPIC_MAX_TOKENS ?? 16000),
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
