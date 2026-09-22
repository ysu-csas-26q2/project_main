import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button, Checkbox, TextField } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { isApiError } from '@/lib/api'
import { hasErrors, validateSignup, type FieldErrors } from '@/lib/validation'

export function SignupPage() {
  const navigate = useNavigate()
  const { signup } = useAuth()
  const { showToast } = useToast()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [agreed, setAgreed] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)

  const submit = async () => {
    const nextErrors = validateSignup(name, email, password, confirm, agreed)
    setErrors(nextErrors)
    if (hasErrors(nextErrors)) return

    setSubmitting(true)
    try {
      await signup(name, email, password)
      showToast('가입을 완료했어요. 환영해요!', 'success')
      navigate('/planner', { replace: true })
    } catch (err) {
      // 서버가 특정 입력칸의 문제(중복 이메일 등)를 알려주면 그 칸 아래에 표시한다.
      if (isApiError(err) && err.field) {
        setErrors({ [err.field]: err.message })
      } else {
        showToast(err instanceof Error ? err.message : '가입에 실패했어요.', 'danger')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      variant="signup"
      heroLines={['설레는 여행의 시작,', '지금 바로 만들어요 ✈️']}
      title="계정 만들기"
      description="계정을 만들고 나만의 국내 여행 일정을 저장하고 공유하세요."
      footer={
        <>
          이미 계정이 있나요?
          <Link to="/login">로그인</Link>
        </>
      }
    >
      <form
        className="auth__form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          void submit()
        }}
      >
        <TextField
          label="이름"
          autoComplete="name"
          placeholder="홍길동"
          value={name}
          error={errors.name}
          disabled={submitting}
          onChange={(e) => setName(e.target.value)}
        />

        <TextField
          label="이메일"
          type="email"
          autoComplete="email"
          placeholder="travel@example.com"
          value={email}
          error={errors.email}
          disabled={submitting}
          onChange={(e) => setEmail(e.target.value)}
        />

        <TextField
          label="비밀번호"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="8자 이상 입력"
          value={password}
          error={errors.password}
          disabled={submitting}
          onChange={(e) => setPassword(e.target.value)}
          trailing={
            <button
              type="button"
              className="field__toggle"
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? '숨기기' : '보기'}
            </button>
          }
        />

        <TextField
          label="비밀번호 확인"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          placeholder="비밀번호를 한 번 더 입력"
          value={confirm}
          error={errors.confirm}
          disabled={submitting}
          onChange={(e) => setConfirm(e.target.value)}
        />

        <Checkbox
          label="이용약관 및 개인정보처리방침에 동의합니다"
          checked={agreed}
          error={errors.agreed}
          disabled={submitting}
          onChange={(e) => setAgreed(e.target.checked)}
        />

        <Button type="submit" size="lg" fullWidth disabled={submitting} aria-busy={submitting}>
          {submitting ? '가입 중…' : '회원가입'}
        </Button>
      </form>

      <div className="auth__divider">또는</div>

      <button
        type="button"
        className="auth__google"
        onClick={() => showToast('Google 로그인은 아직 준비 중이에요.', 'default')}
      >
        <span aria-hidden="true">G</span> Google로 계속하기
      </button>
    </AuthLayout>
  )
}
