const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export const isValidEmail = (value: string) => EMAIL_RE.test(value.trim())

export const isValidPassword = (value: string) => value.length >= 8

export interface FieldErrors {
  [field: string]: string | undefined
}

export function validateLogin(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {}
  if (!email.trim()) errors.email = '이메일을 입력해 주세요.'
  else if (!isValidEmail(email)) errors.email = '이메일 형식을 확인해 주세요.'
  if (!password) errors.password = '비밀번호를 입력해 주세요.'
  else if (!isValidPassword(password)) errors.password = '비밀번호는 8자 이상이어야 해요.'
  return errors
}

export function validateSignup(
  name: string,
  email: string,
  password: string,
  confirm: string,
  agreed: boolean,
): FieldErrors {
  const errors: FieldErrors = { ...validateLogin(email, password) }
  if (!name.trim()) errors.name = '이름을 입력해 주세요.'
  else if (name.trim().length > 50) errors.name = '이름은 50자 이하로 입력해 주세요.'
  if (!confirm) errors.confirm = '비밀번호를 한 번 더 입력해 주세요.'
  else if (password !== confirm) errors.confirm = '비밀번호가 일치하지 않아요.'
  if (!agreed) errors.agreed = '이용약관에 동의해 주세요.'
  return errors
}

export function validatePasswordChange(
  current: string,
  next: string,
  confirm: string,
): FieldErrors {
  const errors: FieldErrors = {}
  if (!current) errors.current = '현재 비밀번호를 입력해 주세요.'
  if (!next) errors.next = '새 비밀번호를 입력해 주세요.'
  else if (!isValidPassword(next)) errors.next = '새 비밀번호는 8자 이상이어야 해요.'
  else if (next === current) errors.next = '현재 비밀번호와 다르게 설정해 주세요.'
  if (next !== confirm) errors.confirm = '새 비밀번호가 일치하지 않아요.'
  return errors
}

export const hasErrors = (errors: FieldErrors) =>
  Object.values(errors).some((message) => Boolean(message))
