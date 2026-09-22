import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthLayout } from '@/components/layout/AuthLayout'
import { Button, Checkbox, TextField } from '@/components/ui'
import { useAuth } from '@/context/AuthContext'
import { useToast } from '@/context/ToastContext'
import { isApiError } from '@/lib/api'
import { hasErrors, validateLogin, type FieldErrors } from '@/lib/validation'

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { login } = useAuth()
  const { showToast } = useToast()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(true)
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)

  // ProtectedRoute 가 넘겨준 원래 목적지가 있으면 로그인 후 그곳으로 돌려보낸다.
  const from = (location.state as { from?: string } | null)?.from ?? '/planner'

  const submit = async () => {
    const nextErrors = validateLogin(email, password)
    setErrors(nextErrors)
    if (hasErrors(nextErrors)) return

    setSubmitting(true)
    try {
      await login(email, password, { remember })
      navigate(from, { replace: true })
    } catch (err) {
      if (isApiError(err) && err.status === 401) {
        setErrors({ password: err.message })
      } else if (isApiError(err) && err.field) {
        setErrors({ [err.field]: err.message })
      } else {
        showToast(err instanceof Error ? err.message : '로그인에 실패했어요.', 'danger')
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout
      variant="login"
      heroLines={['나만의 국내 여행,', 'AI가 설계해 드릴게요.']}
      title="다시 만나 반가워요 👋"
      description="저장한 여행과 AI 대화를 이어서 계획해 보세요."
      footer={
        <>
          처음이신가요?
          <Link to="/signup">회원가입</Link>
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
          autoComplete="current-password"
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

        <div className="auth__row">
          <Checkbox
            label="로그인 상태 유지"
            checked={remember}
            disabled={submitting}
            onChange={(e) => setRemember(e.target.checked)}
          />
          <button
            type="button"
            className="auth__link"
            onClick={() => showToast('비밀번호 재설정 메일을 보냈어요.', 'success')}
          >
            비밀번호 찾기
          </button>
        </div>

        <Button type="submit" size="lg" fullWidth disabled={submitting} aria-busy={submitting}>
          {submitting ? '로그인 중…' : '로그인'}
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
