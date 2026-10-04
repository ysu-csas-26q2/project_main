import { useCallback, useEffect, useRef, useState } from 'react'
import { useMapsLibrary } from '@vis.gl/react-google-maps'
import { useGoogleMapsReady } from './useGoogleMapsReady'
import type { PlaceLocation } from '@/types'

export interface PlaceSuggestion {
  placeId: string
  /** 굵게 보여줄 주 텍스트. 예: '강남역' */
  mainText: string
  /** 보조 텍스트. 예: '대한민국 서울특별시 강남구' */
  secondaryText: string
}

interface Options {
  /** 입력 후 요청까지 대기(ms) */
  debounceMs?: number
  /** 이 글자 수 미만이면 요청하지 않는다 */
  minLength?: number
  /** 자동완성을 끌 때 (예: 사용자가 항목을 막 골랐을 때) */
  enabled?: boolean
}

/**
 * Google Places Autocomplete (신규 `AutocompleteSuggestion` API).
 *
 * - 세션 토큰을 써서 "입력 여러 번 + 상세 조회 1번" 을 한 세션으로 과금한다.
 * - 한국 결과만(`includedRegionCodes: ['kr']`), 한국어로.
 * - 키가 없거나 스크립트가 아직이면 suggestions 는 항상 [] (화면은 일반 입력창으로 동작).
 */
export function usePlaceAutocomplete(input: string, options: Options = {}) {
  const { debounceMs = 250, minLength = 2, enabled = true } = options

  const readiness = useGoogleMapsReady()
  const places = useMapsLibrary('places')
  const available = readiness === 'ready' && places !== null

  const [suggestions, setSuggestions] = useState<PlaceSuggestion[]>([])
  const [loading, setLoading] = useState(false)

  /* placeId → 예측 객체 (toPlace() 를 호출해야 해서 원본을 들고 있는다) */
  const predictionsRef = useRef(new Map<string, google.maps.places.PlacePrediction>())
  const sessionRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null)
  const requestSeq = useRef(0)

  const clear = useCallback(() => {
    setSuggestions([])
    setLoading(false)
    predictionsRef.current.clear()
  }, [])

  useEffect(() => {
    const query = input.trim()
    if (!available || !enabled || query.length < minLength) {
      clear()
      return
    }

    const seq = ++requestSeq.current
    setLoading(true)

    const timer = window.setTimeout(async () => {
      try {
        sessionRef.current ??= new places!.AutocompleteSessionToken()
        const { suggestions: raw } = await places!.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: query,
          language: 'ko',
          region: 'kr',
          includedRegionCodes: ['kr'],
          sessionToken: sessionRef.current,
        })
        if (seq !== requestSeq.current) return

        const next: PlaceSuggestion[] = []
        predictionsRef.current.clear()
        for (const s of raw) {
          const p = s.placePrediction
          if (!p) continue
          predictionsRef.current.set(p.placeId, p)
          next.push({
            placeId: p.placeId,
            mainText: p.mainText?.text ?? p.text.text,
            secondaryText: p.secondaryText?.text ?? '',
          })
        }
        setSuggestions(next.slice(0, 6))
      } catch (err) {
        if (seq !== requestSeq.current) return
        console.warn('[maps] 주소 자동완성 실패:', err)
        setSuggestions([])
      } finally {
        if (seq === requestSeq.current) setLoading(false)
      }
    }, debounceMs)

    return () => window.clearTimeout(timer)
  }, [input, available, enabled, minLength, debounceMs, places, clear])

  /** 제안 항목을 골랐을 때 좌표·주소를 가져온다. 세션은 여기서 끝난다. */
  const resolve = useCallback(
    async (placeId: string): Promise<PlaceLocation | null> => {
      const prediction = predictionsRef.current.get(placeId)
      if (!prediction) return null
      try {
        const place = prediction.toPlace()
        await place.fetchFields({ fields: ['displayName', 'formattedAddress', 'location'] })
        const loc = place.location
        if (!loc) return null
        return {
          placeId,
          name: place.displayName ?? prediction.mainText?.text ?? prediction.text.text,
          address: place.formattedAddress ?? prediction.secondaryText?.text ?? '',
          lat: loc.lat(),
          lng: loc.lng(),
        }
      } catch (err) {
        console.warn('[maps] 장소 상세 조회 실패:', err)
        return null
      } finally {
        /* fetchFields 로 세션 종료 → 다음 입력부터 새 세션 */
        sessionRef.current = null
        clear()
      }
    },
    [clear],
  )

  return { available, suggestions, loading, resolve, clear }
}
