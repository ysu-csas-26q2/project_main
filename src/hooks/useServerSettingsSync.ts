import { useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import { useSettings } from '@/context/SettingsContext'
import { settingsApi } from '@/lib/settingsApi'

/**
 * 로그인하면 서버에 저장된 기본 출발지를 불러와 로컬 설정에 덮어쓴다.
 * 서버에 저장한 적이 없으면 로컬 값을 그대로 둔다. 실패해도 로컬 값으로 계속 동작한다.
 */
export function useServerSettingsSync() {
  const { token } = useAuth()
  const { settings, saveSection } = useSettings()
  const preferredTransport = settings.departure.preferredTransport

  useEffect(() => {
    if (!token) return
    let cancelled = false
    settingsApi
      .getDeparture(token)
      .then(({ departure }) => {
        if (cancelled || !departure) return
        saveSection('departure', {
          origin: departure.origin,
          originLocation: departure.originLocation,
          preferredTransport,
        })
      })
      .catch((err: unknown) => console.warn('[settings] 출발지 불러오기 실패:', err))
    return () => {
      cancelled = true
    }
    // 토큰이 바뀔 때(로그인·계정 전환)만 불러온다.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])
}
