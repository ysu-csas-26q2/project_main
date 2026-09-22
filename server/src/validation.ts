import { HttpError } from './errors.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 72 // bcrypt 입력 한계
export const NAME_MAX = 50

const str = (value: unknown) => (typeof value === 'string' ? value : '')

export interface SignupInput {
  name: string
  email: string
  password: string
}

export interface LoginInput {
  email: string
  password: string
}

export function parseSignup(body: unknown): SignupInput {
  const raw = (body ?? {}) as Record<string, unknown>
  const name = str(raw.name).trim()
  const email = str(raw.email).trim().toLowerCase()
  const password = str(raw.password)

  if (!name) throw new HttpError(400, 'VALIDATION', '이름을 입력해 주세요.', 'name')
  if (name.length > NAME_MAX)
    throw new HttpError(400, 'VALIDATION', `이름은 ${NAME_MAX}자 이하로 입력해 주세요.`, 'name')
  if (!email) throw new HttpError(400, 'VALIDATION', '이메일을 입력해 주세요.', 'email')
  if (!EMAIL_RE.test(email) || email.length > 255)
    throw new HttpError(400, 'VALIDATION', '이메일 형식을 확인해 주세요.', 'email')
  if (!password) throw new HttpError(400, 'VALIDATION', '비밀번호를 입력해 주세요.', 'password')
  if (password.length < PASSWORD_MIN)
    throw new HttpError(400, 'VALIDATION', `비밀번호는 ${PASSWORD_MIN}자 이상이어야 해요.`, 'password')
  if (password.length > PASSWORD_MAX)
    throw new HttpError(400, 'VALIDATION', `비밀번호는 ${PASSWORD_MAX}자 이하로 입력해 주세요.`, 'password')

  return { name, email, password }
}

export function parseLogin(body: unknown): LoginInput {
  const raw = (body ?? {}) as Record<string, unknown>
  const email = str(raw.email).trim().toLowerCase()
  const password = str(raw.password)

  if (!email) throw new HttpError(400, 'VALIDATION', '이메일을 입력해 주세요.', 'email')
  if (!password) throw new HttpError(400, 'VALIDATION', '비밀번호를 입력해 주세요.', 'password')

  return { email, password }
}
