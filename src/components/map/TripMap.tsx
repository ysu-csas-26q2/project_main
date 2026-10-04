import { useMemo } from 'react'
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

  return <GoogleMapCanvas {...props} places={geoPlaces} />
}
