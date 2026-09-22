import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  type ReactNode,
} from 'react'
import { useLocalStorage } from '@/hooks/useLocalStorage'
import { defaultSettings } from '@/data/settings'
import type { FontSizePreference, Settings } from '@/types'

type SettingsSection = keyof Settings

interface SettingsContextValue {
  settings: Settings
  /** 섹션 단위 저장. 설정 화면의 "저장" 버튼이 호출한다. */
  saveSection: <K extends SettingsSection>(section: K, value: Settings[K]) => void
  resetAll: () => void
}

const SettingsContext = createContext<SettingsContextValue | null>(null)

const STORAGE_KEY = 'yeojeong.settings'

const FONT_SCALE: Record<FontSizePreference, string> = {
  small: '0.92',
  medium: '1',
  large: '1.12',
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings, resetAll] = useLocalStorage<Settings>(
    STORAGE_KEY,
    defaultSettings,
  )

  const { theme, fontSize, highContrast } = settings.appearance

  /** 외관 설정을 <html> 의 data 속성 / CSS 변수로 반영 */
  useEffect(() => {
    const root = document.documentElement
    const media = window.matchMedia('(prefers-color-scheme: dark)')

    const applyTheme = () => {
      const resolved = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme
      root.dataset.theme = resolved
    }

    applyTheme()
    root.dataset.contrast = highContrast ? 'high' : 'normal'
    root.style.setProperty('--font-scale', FONT_SCALE[fontSize])

    if (theme !== 'system') return
    media.addEventListener('change', applyTheme)
    return () => media.removeEventListener('change', applyTheme)
  }, [theme, fontSize, highContrast])

  const saveSection = useCallback<SettingsContextValue['saveSection']>(
    (section, value) => setSettings((prev) => ({ ...prev, [section]: value })),
    [setSettings],
  )

  const value = useMemo<SettingsContextValue>(
    () => ({ settings, saveSection, resetAll }),
    [settings, saveSection, resetAll],
  )

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
}

export function useSettings() {
  const ctx = useContext(SettingsContext)
  if (!ctx) throw new Error('useSettings 는 SettingsProvider 안에서만 사용할 수 있어요.')
  return ctx
}
