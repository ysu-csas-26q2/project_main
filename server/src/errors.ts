import type { ErrorRequestHandler } from 'express'

/**
 * 클라이언트에 그대로 내려보낼 수 있는 에러.
 * `field` 가 있으면 프론트가 해당 입력칸 아래에 메시지를 표시한다.
 */
export class HttpError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string,
    public readonly field?: string,
  ) {
    super(message)
    this.name = 'HttpError'
  }
}

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof HttpError) {
    res.status(err.status).json({ code: err.code, message: err.message, field: err.field })
    return
  }

  // express.json() 이 잘못된 JSON 을 받았을 때
  if (err instanceof SyntaxError && 'body' in err) {
    res.status(400).json({ code: 'BAD_JSON', message: '요청 형식이 올바르지 않아요.' })
    return
  }

  console.error(err)
  res.status(500).json({ code: 'INTERNAL', message: '서버에 문제가 생겼어요. 잠시 후 다시 시도해 주세요.' })
}
