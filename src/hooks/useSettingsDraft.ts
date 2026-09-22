import { useCallback, useEffect, useMemo, useState } from 'react'
import { useSettings } from '@/context/SettingsContext'
import { useToast } from '@/context/ToastContext'
import type { Settings } from '@/types'

/**
 * 설정 섹션의 임시 편집 상태를 관리한다.
 * 화면에서는 draft 를 보여주고, "저장"을 눌렀을 때만 전역 설정에 반영한다.
 */
export function useSettingsDraft<K extends keyof Settings>(section: K) {
  const { settings, saveSection } = useSettings()
  const { showToast } = useToast()
  const saved = settings[section]

  const [draft, setDraft] = useState<Settings[K]>(saved)

  /* 다른 곳에서 설정이 바뀌면 (초기화 등) draft 를 다시 맞춘다 */
  useEffect(() => {
    setDraft(saved)
  }, [saved])

  const dirty = useMemo(
    () => JSON.stringify(draft) !== JSON.stringify(saved),
    [draft, saved],
  )

  /** 부분 업데이트 — patch 로 넘긴 키만 바꾼다 */
  const update = useCallback(
    (patch: Partial<Settings[K]>) => setDraft((prev) => ({ ...prev, ...patch })),
    [],
  )

  const save = useCallback(() => {
    saveSection(section, draft)
    showToast('변경 사항을 저장했어요.', 'success')
  }, [saveSection, section, draft, showToast])

  const cancel = useCallback(() => setDraft(saved), [saved])

  return { draft, update, setDraft, dirty, save, cancel }
}
