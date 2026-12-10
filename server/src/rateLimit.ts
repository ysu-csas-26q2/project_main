import { rateLimit, type Options } from 'express-rate-limit'

/**
 * 요청 빈도 제한. 메모리 저장소라 서버를 여러 대로 늘리면 각자 따로 센다.
 * (그때는 express-rate-limit 의 Redis store 등으로 바꾼다)
 */
const base = (options: Partial<Options> & { message: string }): ReturnType<typeof rateLimit> =>
  rateLimit({
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    ...options,
    message: { code: 'RATE_LIMITED', message: options.message },
  })

/** 전체 API — 비정상적인 대량 요청만 막는다 */
export const apiLimiter = base({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  message: '요청이 너무 많아요. 잠시 후 다시 시도해 주세요.',
})

/** 로그인 · 가입 — 비밀번호 대입(brute force)과 계정 대량 생성 방지 */
export const authLimiter = base({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: '로그인 시도가 너무 많아요. 15분 후 다시 시도해 주세요.',
})

/**
 * AI 채팅 — 호출마다 Anthropic · Google Maps 비용이 발생하므로 사용자별로 제한한다.
 * requireAuth 뒤에 두어 req.userId 로 센다.
 */
export const aiLimiter = base({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  keyGenerator: (req) => `user:${req.userId ?? 'anonymous'}`,
  message: 'AI 요청 한도(시간당 30회)를 넘었어요. 잠시 후 다시 시도해 주세요.',
})
