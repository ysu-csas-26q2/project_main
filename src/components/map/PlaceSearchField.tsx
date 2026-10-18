import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { TextField, type TextFieldProps } from '@/components/ui'
import { usePlaceAutocomplete } from '@/hooks/usePlaceAutocomplete'
import type { PlaceLocation } from '@/types'
import './PlaceSearchField.css'

export interface PlaceSearchFieldProps
  extends Omit<TextFieldProps, 'value' | 'onChange' | 'onSelect' | 'trailing'> {
  value: string
  /** 사용자가 직접 타이핑할 때 (자동완성 선택값은 무효가 된다) */
  onChangeText: (text: string) => void
  /** 제안 목록에서 하나를 골랐을 때 */
  onSelectPlace: (place: PlaceLocation) => void
  /** 현재 확정된 장소 (있으면 입력창 아래 주소를 보여준다) */
  selected?: PlaceLocation
  /** 이 장소 유형만 제안한다. 예: STATION_PLACE_TYPES */
  placeTypes?: readonly string[]
}

/* 목록이 바뀐 직후의 클릭은 사용자가 의도한 항목이 아닐 수 있어 무시한다 (ms) */
const CLICK_GUARD_MS = 300

/**
 * Google Places 자동완성이 붙은 텍스트 입력.
 * 키가 없거나 스크립트 로드 전이면 제안 없이 일반 TextField 로 동작한다.
 */
export function PlaceSearchField({
  value,
  onChangeText,
  onSelectPlace,
  selected,
  placeTypes,
  hint,
  id,
  ...rest
}: PlaceSearchFieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const listId = `${inputId}-listbox`

  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [resolving, setResolving] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  /* 방금 선택해서 값이 바뀐 경우에는 다시 검색하지 않는다 */
  const justSelected = selected?.name === value
  const { available, suggestions, loading, resolve } = usePlaceAutocomplete(value, {
    enabled: open && !justSelected,
    placeTypes,
  })
  const listChangedAt = useRef(0)

  /* 바깥 클릭으로 닫기 */
  useEffect(() => {
    if (!open) return
    const onPointerDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  useEffect(() => {
    setActiveIndex(-1)
    listChangedAt.current = Date.now()
  }, [suggestions])

  const pick = async (placeId: string) => {
    setResolving(true)
    const place = await resolve(placeId)
    setResolving(false)
    setOpen(false)
    if (place) onSelectPlace(place)
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    /* 한글 조합 중에는 macOS 에서 방향키·엔터 keydown 이 한 번 더 들어와 항목이 하나씩 밀린다 */
    if (e.nativeEvent.isComposing || e.keyCode === 229) return
    if (!open || suggestions.length === 0) {
      if (e.key === 'ArrowDown' && suggestions.length > 0) setOpen(true)
      return
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setActiveIndex((i) => (i + 1) % suggestions.length)
        break
      case 'ArrowUp':
        e.preventDefault()
        setActiveIndex((i) => (i <= 0 ? suggestions.length - 1 : i - 1))
        break
      case 'Enter':
        if (activeIndex >= 0) {
          e.preventDefault()
          void pick(suggestions[activeIndex]!.placeId)
        }
        break
      case 'Escape':
        e.preventDefault()
        setOpen(false)
        break
    }
  }

  const showList = available && open && !justSelected && (suggestions.length > 0 || loading)
  const activeId = activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined

  const resolvedHint =
    hint ??
    (selected && justSelected
      ? selected.address
      : available
        ? '두 글자 이상 입력하면 장소를 제안해 드려요.'
        : undefined)

  return (
    <div className="place-search" ref={rootRef}>
      <TextField
        {...rest}
        id={inputId}
        value={value}
        hint={showList ? undefined : resolvedHint}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={showList ? listId : undefined}
        aria-activedescendant={activeId}
        autoComplete="off"
        onChange={(e) => {
          onChangeText(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        trailing={
          resolving || loading ? (
            <span className="place-search__spinner" aria-label="검색 중" />
          ) : selected && justSelected ? (
            <span className="place-search__check" aria-label="위치 확인됨">
              ✓
            </span>
          ) : undefined
        }
      />

      {showList && (
        <ul className="place-search__list" id={listId} role="listbox">
          {suggestions.map((s, index) => (
            <li
              key={s.placeId}
              id={`${listId}-opt-${index}`}
              role="option"
              aria-selected={index === activeIndex}
              className={`place-search__option ${index === activeIndex ? 'is-active' : ''}`}
              onMouseEnter={() => setActiveIndex(index)}
              /* mousedown 에서는 입력창 포커스만 유지하고, 선택은 click 에서 한다.
                 누르는 사이 목록이 바뀌면 click 이 이 항목에 오지 않아 엉뚱한 장소가 선택되지 않는다 */
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => {
                if (Date.now() - listChangedAt.current < CLICK_GUARD_MS) return
                void pick(s.placeId)
              }}
            >
              <span className="place-search__main">{s.mainText}</span>
              {s.secondaryText && (
                <span className="place-search__secondary">{s.secondaryText}</span>
              )}
            </li>
          ))}
          {loading && suggestions.length === 0 && (
            <li className="place-search__empty" aria-hidden="true">
              검색 중…
            </li>
          )}
          <li className="place-search__attribution" aria-hidden="true">
            powered by Google
          </li>
        </ul>
      )}
    </div>
  )
}
