import { useCallback, useEffect, useState } from 'react'

/**
 * localStorage 에 동기화되는 useState.
 * SSR/프라이빗 모드에서 접근이 막혀도 앱이 죽지 않도록 모든 접근을 try/catch 로 감싼다.
 */
export function useLocalStorage<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = window.localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : initialValue
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* 저장 실패는 무시 (용량 초과 · 접근 차단) */
    }
  }, [key, value])

  const reset = useCallback(() => {
    setValue(initialValue)
    try {
      window.localStorage.removeItem(key)
    } catch {
      /* noop */
    }
    // initialValue 는 리터럴로 넘어오는 경우가 많아 의존성에서 제외한다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return [value, setValue, reset] as const
}
