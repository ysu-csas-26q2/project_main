import type { ReactNode } from 'react'
import { APIProvider } from '@vis.gl/react-google-maps'
import { GOOGLE_MAPS_API_KEY, googleMapsEnabled } from '@/lib/googleMaps'

/**
 * Google Maps JavaScript API 로더.
 * 키가 없으면 아무것도 하지 않고 children 만 그린다 — 지도/자동완성 컴포넌트는 각자 폴백을 가진다.
 * 로드 실패 여부는 소비 컴포넌트가 `useGoogleMapsReady()` 로 확인한다.
 */
export function GoogleMapsProvider({ children }: { children: ReactNode }) {
  if (!googleMapsEnabled) return <>{children}</>

  return (
    <APIProvider
      apiKey={GOOGLE_MAPS_API_KEY}
      /* 기본값 weekly 는 매주 바뀌어 마커 생성자 회귀가 그대로 들어온다 → 안정 채널로 고정 */
      version="quarterly"
      language="ko"
      region="KR"
      libraries={['places', 'marker']}
      onError={(err) => console.error('[maps] Google Maps 스크립트를 불러오지 못했어요:', err)}
    >
      {children}
    </APIProvider>
  )
}
