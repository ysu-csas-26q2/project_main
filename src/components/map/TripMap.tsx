import { Component, useEffect, useMemo, type ErrorInfo, type ReactNode } from 'react'
import { useGoogleMapsReady } from '@/hooks/useGoogleMapsReady'
import { hasGeo } from '@/lib/googleMaps'
import { GoogleMapCanvas } from './GoogleMapCanvas'
import { MapCanvas, type MapCanvasProps } from './MapCanvas'
import './MapCanvas.css'

export type TripMapProps = MapCanvasProps

/**
 * 동선 지도 진입점.
 * - Google Maps 키가 있고 스크립트가 준비됐고, 좌표가 있는 장소가 하나라도 있으면 → 실제 지도
 * - 그 외(키 없음 · 로드 실패 · 구버전 여행 데이터) → SVG 목업
 *
 * 화면(MapView / TimelineView)은 이 컴포넌트만 쓰고 어떤 지도가 그려지는지 신경 쓰지 않는다.
 */
export function TripMap(props: TripMapProps) {
  const readiness = useGoogleMapsReady()
  const geoPlaces = useMemo(() => props.places.filter(hasGeo), [props.places])

  /* 개발 중 목업으로 떨어진 이유를 콘솔에 알려 준다 (조용한 폴백 디버깅용) */
  useEffect(() => {
    if (!import.meta.env.DEV || props.places.length === 0) return
    if (readiness === 'disabled') {
      console.warn(
        '[maps] VITE_GOOGLE_MAPS_API_KEY 가 비어 있어 SVG 목업 지도를 표시합니다. 프로젝트 루트 .env 에 키를 넣고 Vite 개발 서버를 재시작하세요.',
      )
    } else if (readiness === 'failed') {
      console.warn(
        '[maps] Google Maps 스크립트 로드/인증 실패로 SVG 목업 지도를 표시합니다. 키의 "Maps JavaScript API" 활성화 · 결제 계정 · HTTP 리퍼러 제한을 확인하세요.',
      )
    } else if (geoPlaces.length === 0) {
      console.warn(
        '[maps] 이 여행의 장소에 위도·경도가 없어 SVG 목업 지도를 표시합니다. (Google Maps 연동 이전에 만든 여행이면 일정을 다시 생성하세요)',
      )
    }
  }, [readiness, geoPlaces.length, props.places.length])

  /* 좌표가 없는 옛 데이터거나 구글지도를 못 쓰면 목업 */
  if (geoPlaces.length === 0 || readiness === 'disabled' || readiness === 'failed') {
    return <MapCanvas {...props} />
  }

  if (readiness === 'loading') {
    return (
      <div className={`map ${props.compact ? 'map--compact' : ''}`} aria-busy="true">
        <div className="map__region">
          <span aria-hidden="true">🇰🇷</span> {props.regionLabel}
        </div>
        {!props.compact && <p className="map__loading">지도를 불러오는 중…</p>}
      </div>
    )
  }

  return (
    <GoogleMapErrorBoundary fallback={<MapCanvas {...props} />}>
      <GoogleMapCanvas {...props} places={geoPlaces} />
    </GoogleMapErrorBoundary>
  )
}

/**
 * 구글 지도 내부에서 예외가 나면 React 트리 전체가 내려가 화면이 통째로 비어 버린다(블랙 스크린).
 * 지도 영역만 SVG 목업으로 바꿔 앱은 계속 쓸 수 있게 하고, 원인은 콘솔에 남긴다.
 */
class GoogleMapErrorBoundary extends Component<
  { children: ReactNode; fallback: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    console.error(
      `[maps] Google 지도 렌더링 중 오류가 나서 목업 지도로 전환했어요 (Maps JS ${window.google?.maps?.version ?? '?'}):`,
      error,
      info.componentStack,
    )
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}
