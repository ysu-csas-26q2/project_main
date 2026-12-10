import { randomUUID } from 'node:crypto'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { Router, type RequestHandler } from 'express'
import { pool, type UserRow } from './db.js'
import { env } from './env.js'
import { HttpError } from './errors.js'
import { authLimiter } from './rateLimit.js'
import { parseLogin, parsePasswordChange, parseSignup } from './validation.js'

const BCRYPT_ROUNDS = 12

/** 클라이언트로 내려보내는 사용자 형태 (프론트 `User` 타입과 동일) */
export interface PublicUser {
  id: string
  name: string
  email: string
  avatarEmoji: string
}

const toPublicUser = (row: UserRow): PublicUser => ({
  id: row.id,
  name: row.name,
  email: row.email,
  avatarEmoji: row.avatar_emoji,
})

const signToken = (userId: string) =>
  jwt.sign({ sub: userId }, env.jwt.secret, {
    algorithm: 'HS256',
    expiresIn: env.jwt.expiresIn as jwt.SignOptions['expiresIn'],
  })

async function findUserByEmail(email: string): Promise<UserRow | undefined> {
  const rows = await pool.query<UserRow[]>('SELECT * FROM users WHERE email = ? LIMIT 1', [email])
  return rows[0]
}

async function findUserById(id: string): Promise<UserRow | undefined> {
  const rows = await pool.query<UserRow[]>('SELECT * FROM users WHERE id = ? LIMIT 1', [id])
  return rows[0]
}

/** Authorization: Bearer <token> 을 검증해 req.userId 에 넣는다. */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const header = req.header('authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice('Bearer '.length) : ''
  if (!token) return next(new HttpError(401, 'UNAUTHORIZED', '로그인이 필요해요.'))

  try {
    const payload = jwt.verify(token, env.jwt.secret, { algorithms: ['HS256'] })
    if (typeof payload === 'string' || typeof payload.sub !== 'string') {
      throw new Error('invalid payload')
    }
    req.userId = payload.sub
    next()
  } catch {
    next(new HttpError(401, 'UNAUTHORIZED', '로그인 정보가 만료됐어요. 다시 로그인해 주세요.'))
  }
}

export const authRouter = Router()

/** POST /api/auth/signup  { name, email, password } → { token, user } */
authRouter.post('/signup', authLimiter, async (req, res, next) => {
  try {
    const input = parseSignup(req.body)

    if (await findUserByEmail(input.email)) {
      throw new HttpError(409, 'EMAIL_TAKEN', '이미 가입된 이메일이에요.', 'email')
    }

    const id = randomUUID()
    const passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS)

    try {
      await pool.query(
        'INSERT INTO users (id, email, name, password_hash) VALUES (?, ?, ?, ?)',
        [id, input.email, input.name, passwordHash],
      )
    } catch (err) {
      // 동시 가입 등으로 UNIQUE 제약에 걸린 경우
      if ((err as { code?: string }).code === 'ER_DUP_ENTRY') {
        throw new HttpError(409, 'EMAIL_TAKEN', '이미 가입된 이메일이에요.', 'email')
      }
      throw err
    }

    const user = await findUserById(id)
    if (!user) throw new Error('가입 직후 사용자를 찾을 수 없어요.')

    res.status(201).json({ token: signToken(id), user: toPublicUser(user) })
  } catch (err) {
    next(err)
  }
})

/** POST /api/auth/login  { email, password } → { token, user } */
authRouter.post('/login', authLimiter, async (req, res, next) => {
  try {
    const input = parseLogin(req.body)
    const user = await findUserByEmail(input.email)

    // 존재하지 않는 이메일과 틀린 비밀번호를 구분하지 않아 계정 존재 여부를 노출하지 않는다.
    const ok = user ? await bcrypt.compare(input.password, user.password_hash) : false
    if (!user || !ok) {
      throw new HttpError(401, 'INVALID_CREDENTIALS', '이메일 또는 비밀번호가 올바르지 않아요.')
    }

    res.json({ token: signToken(user.id), user: toPublicUser(user) })
  } catch (err) {
    next(err)
  }
})

/** GET /api/auth/me → { user }  (토큰 유효성 확인 겸 프로필 조회) */
authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await findUserById(req.userId!)
    if (!user) throw new HttpError(401, 'UNAUTHORIZED', '계정을 찾을 수 없어요. 다시 로그인해 주세요.')
    res.json({ user: toPublicUser(user) })
  } catch (err) {
    next(err)
  }
})

/** PUT /api/auth/password  { currentPassword, newPassword } → 204 */
authRouter.put('/password', authLimiter, requireAuth, async (req, res, next) => {
  try {
    const input = parsePasswordChange(req.body)
    const user = await findUserById(req.userId!)
    if (!user) throw new HttpError(401, 'UNAUTHORIZED', '계정을 찾을 수 없어요. 다시 로그인해 주세요.')

    // 401 은 프론트에서 세션 만료로 다루므로, 틀린 현재 비밀번호는 400 + 입력칸 에러로 돌려준다.
    if (!(await bcrypt.compare(input.currentPassword, user.password_hash))) {
      throw new HttpError(400, 'INVALID_PASSWORD', '현재 비밀번호가 올바르지 않아요.', 'current')
    }

    const passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS)
    await pool.query('UPDATE users SET password_hash = ? WHERE id = ?', [passwordHash, user.id])
    res.status(204).end()
  } catch (err) {
    next(err)
  }
})

/** DELETE /api/auth/me → 204  (계정 삭제) */
authRouter.delete('/me', requireAuth, async (req, res, next) => {
  try {
    await pool.query('DELETE FROM users WHERE id = ?', [req.userId])
    res.status(204).end()
  } catch (err) {
    next(err)
  }
})
