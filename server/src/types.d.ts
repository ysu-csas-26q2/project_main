declare global {
  namespace Express {
    interface Request {
      /** requireAuth 미들웨어가 채우는 로그인 사용자 id */
      userId?: string
    }
  }
}

export {}
