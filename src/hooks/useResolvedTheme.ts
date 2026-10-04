import { useEffect, useState } from 'react'
import { useSettings } from '@/context/SettingsContext'

/** 설정의 theme('system' 포함)을 실제 적용 중인 'light' | 'dark' 로 풀어 준다. */
export function useResolvedTheme(): 'light' | 'dark' {
  const { theme } = useSettings().settings.appearance
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches,
  )

  useEffect(() => {
    if (theme !== 'system') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setSystemDark(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [theme])

  if (theme === 'system') return systemDark ? 'dark' : 'light'
  return theme
}
