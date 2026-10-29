import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { isApiError } from '@/lib/api'
import { authApi } from '@/lib/authApi'
import type { User } from '@/types'

interface Session {
  token: string
  user: User
}

interface AuthContextValue {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  /** 앱 시작 직후 저장된 세션을 서버에 확인하는 동안 true */
  isRestoring: boolean
  login: (email: string, password: string, options?: { remember?: boolean }) => Promise<void>
  signup: (name: string, email: string, password: string) => Promise<void>
  logout: () => void
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
  deleteAccount: () => Promise<void>
  updateProfile: (patch: Partial<Pick<User, 'name' | 'email'>>) => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

const STORAGE_KEY = 'yeojeong.auth.session'

/* ---------- 세션 저장소 ----------
 * "로그인 상태 유지" 를 켜면 localStorage(브라우저를 닫아도 유지),
 * 끄면 sessionStorage(탭을 닫으면 사라짐)에 저장한다.
 * 프라이빗 모드 등에서 접근이 막혀도 앱이 죽지 않도록 모두 try/catch 로 감싼다. */

function readSession(): Session | null {
  for (const storage of [window.localStorage, window.sessionStorage]) {
    try {
      const raw = storage.getItem(STORAGE_KEY)
      if (raw) return JSON.parse(raw) as Session
    } catch {
      /* noop */
    }
  }
  return null
}

function writeSession(session: Session, persistent: boolean) {
  clearStoredSession()
  try {
    const storage = persistent ? window.localStorage : window.sessionStorage
    storage.setItem(STORAGE_KEY, JSON.stringify(session))
  } catch {
    /* 저장 실패는 무시 (용량 초과 · 접근 차단) */
  }
}

function clearStoredSession() {
  for (const storage of [window.localStorage, window.sessionStorage]) {
    try {
      storage.removeItem(STORAGE_KEY)
    } catch {
      /* noop */
    }
  }
}

/** 현재 세션이 localStorage 에 있는지(=로그인 유지 옵션이 켜져 있는지) */
function isPersistent() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) !== null
  } catch {
    return false
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(readSession)
  const [isRestoring, setIsRestoring] = useState(() => session !== null)

  // 앱 시작 시 저장된 토큰이 아직 유효한지 서버에 확인한다.
  // 토큰이 만료·무효(401)면 세션을 지우고, 네트워크 오류면 일단 유지한다.
  useEffect(() => {
    if (!session) return
    let cancelled = false

    authApi
      .me(session.token)
      .then(({ user }) => {
        if (cancelled) return
        const next = { token: session.token, user }
        writeSession(next, isPersistent())
        setSession(next)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (isApiError(err) && err.status === 401) {
          clearStoredSession()
          setSession(null)
        }
      })
      .finally(() => {
        if (!cancelled) setIsRestoring(false)
      })

    return () => {
      cancelled = true
    }
    // 마운트 시 1회만 확인한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const login = useCallback<AuthContextValue['login']>(async (email, password, options) => {
    const result = await authApi.login({ email: email.trim(), password })
    writeSession(result, options?.remember ?? true)
    setSession(result)
  }, [])

  const signup = useCallback<AuthContextValue['signup']>(async (name, email, password) => {
    const result = await authApi.signup({ name: name.trim(), email: email.trim(), password })
    writeSession(result, true)
    setSession(result)
  }, [])

  const logout = useCallback(() => {
    clearStoredSession()
    setSession(null)
  }, [])

  const changePassword = useCallback<AuthContextValue['changePassword']>(
    async (currentPassword, newPassword) => {
      if (!session) throw new Error('로그인이 필요해요.')
      await authApi.changePassword(session.token, { currentPassword, newPassword })
    },
    [session],
  )

  const deleteAccount = useCallback(async () => {
    if (session) await authApi.deleteAccount(session.token)
    clearStoredSession()
    setSession(null)
  }, [session])

  const updateProfile = useCallback<AuthContextValue['updateProfile']>((patch) => {
    setSession((prev) => {
      if (!prev) return prev
      const next = { ...prev, user: { ...prev.user, ...patch } }
      writeSession(next, isPersistent())
      return next
    })
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      user: session?.user ?? null,
      token: session?.token ?? null,
      isAuthenticated: Boolean(session),
      isRestoring,
      login,
      signup,
      logout,
      changePassword,
      deleteAccount,
      updateProfile,
    }),
    [session, isRestoring, login, signup, logout, changePassword, deleteAccount, updateProfile],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth 는 AuthProvider 안에서만 사용할 수 있어요.')
  return ctx
}
