import { useEffect, useMemo, useState } from 'react'
import {
  AdvancedMarker,
  AdvancedMarkerAnchorPoint,
  ColorScheme,
  ControlPosition,
  Map as GoogleMap,
  MapControl,
  Polyline,
  useMap,
} from '@vis.gl/react-google-maps'
import { useResolvedTheme } from '@/hooks/useResolvedTheme'
import { boundsOf, cssColor, GOOGLE_MAPS_MAP_ID, KOREA_CENTER, type GeoPlace } from '@/lib/googleMaps'
import './MapCanvas.css'
import './GoogleMapCanvas.css'

export interface GoogleMapCanvasProps {
  /** 좌표가 확인된 장소 (순서대로 선으로 이어진다) */
  places: GeoPlace[]
  /** 지도 좌상단 라벨 */
  regionLabel: string
  /** 줌 컨트롤 노출 여부 */
  controls?: boolean
  /** 축소형(타임라인 사이드 미니맵) — 상호작용 없음 */
  compact?: boolean
  selectedPlaceId?: string | null
  onSelectPlace?: (placeId: string) => void
}

/** 지도 하나당 고유 id (같은 화면에 미니맵과 큰 지도가 공존할 수 있다) */
let mapSeq = 0

/**
 * Google Maps JavaScript API 기반 동선 지도.
 * 핀 디자인은 SVG 목업(MapCanvas)과 동일한 `.map-pin` 스타일을 그대로 쓴다.
 */
export function GoogleMapCanvas({
  places,
  regionLabel,
  controls = true,
  compact = false,
  selectedPlaceId = null,
  onSelectPlace,
}: GoogleMapCanvasProps) {
  const [mapDomId] = useState(() => `trip-map-${++mapSeq}`)
  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const theme = useResolvedTheme()

  const bounds = useMemo(() => boundsOf(places), [places])
  const path = useMemo(() => places.map((p) => ({ lat: p.lat, lng: p.lng })), [places])

  /* 동선 색은 토큰에서 읽는다 (테마가 바뀌면 다시 계산) */
  const routeColor = useMemo(() => cssColor('--map-route', '#f2683c'), [theme])
  const haloColor = theme === 'dark' ? 'rgba(0,0,0,0.55)' : 'rgba(255,255,255,0.85)'

  const padding = compact ? 28 : 64

  return (
    <div className={`map gmap ${compact ? 'map--compact' : ''}`}>
      {/* colorScheme 은 생성 시점에만 적용되므로 테마가 바뀌면 지도를 다시 만든다 */}
      <GoogleMap
        key={theme}
        id={mapDomId}
        className="gmap__inner"
        mapId={GOOGLE_MAPS_MAP_ID}
        colorScheme={theme === 'dark' ? ColorScheme.DARK : ColorScheme.LIGHT}
        defaultCenter={KOREA_CENTER}
        defaultZoom={7}
        {...(bounds ? { defaultBounds: { ...bounds, padding } } : {})}
        gestureHandling={compact ? 'none' : 'greedy'}
        disableDefaultUI
        scaleControl={controls && !compact}
        keyboardShortcuts={!compact}
        clickableIcons={false}
        reuseMaps={false}
      >
        <FitToPlaces bounds={bounds} padding={padding} />
        <PanToSelected places={places} selectedPlaceId={selectedPlaceId} />

        {path.length > 1 && (
          <>
            <Polyline
              path={path}
              geodesic
              clickable={false}
              strokeColor={haloColor}
              strokeOpacity={1}
              strokeWeight={compact ? 5 : 8}
              zIndex={1}
            />
            <Polyline
              path={path}
              geodesic
              clickable={false}
              strokeColor={routeColor}
              strokeOpacity={1}
              strokeWeight={compact ? 2.5 : 3.5}
              zIndex={2}
            />
          </>
        )}

        {places.map((place) => {
          const active = place.id === selectedPlaceId || place.id === hoveredId
          const PinTag = onSelectPlace ? 'button' : 'span'
          return (
            <AdvancedMarker
              key={place.id}
              position={{ lat: place.lat, lng: place.lng }}
              anchorPoint={AdvancedMarkerAnchorPoint.CENTER}
              title={place.address ? `${place.name} · ${place.address}` : place.name}
              zIndex={active ? 100 : place.order}
              onClick={onSelectPlace ? () => onSelectPlace(place.id) : undefined}
            >
              <PinTag
                {...(onSelectPlace
                  ? {
                      type: 'button' as const,
                      onMouseEnter: () => setHoveredId(place.id),
                      onMouseLeave: () => setHoveredId(null),
                      onFocus: () => setHoveredId(place.id),
                      onBlur: () => setHoveredId(null),
                    }
                  : {})}
                className={`map-pin ${active ? 'is-active' : ''}`}
              >
                <span className="map-pin__order">{place.order}</span>
                <span className="map-pin__name">{place.name}</span>
                {place.legIcon && (
                  <span className="map-pin__leg" aria-hidden="true">
                    {place.legIcon}
                  </span>
                )}
              </PinTag>
            </AdvancedMarker>
          )
        })}

        {controls && !compact && <ZoomControls bounds={bounds} padding={padding} />}
      </GoogleMap>

      <div className="map__region">
        <span aria-hidden="true">🇰🇷</span> {regionLabel}
      </div>
    </div>
  )
}

/* ----------------------------- 내부 보조 컴포넌트 ----------------------------- */

/** 장소 목록(Day 필터)이 바뀔 때마다 모든 핀이 보이도록 카메라를 맞춘다 */
function FitToPlaces({
  bounds,
  padding,
}: {
  bounds: google.maps.LatLngBoundsLiteral | null
  padding: number
}) {
  const map = useMap()
  useEffect(() => {
    if (!map || !bounds) return
    map.fitBounds(bounds, padding)
  }, [map, bounds, padding])
  return null
}

/** 요약 패널 등에서 장소를 고르면 그 핀으로 부드럽게 이동 */
function PanToSelected({
  places,
  selectedPlaceId,
}: {
  places: GeoPlace[]
  selectedPlaceId: string | null
}) {
  const map = useMap()
  useEffect(() => {
    if (!map || !selectedPlaceId) return
    const place = places.find((p) => p.id === selectedPlaceId)
    if (place) map.panTo({ lat: place.lat, lng: place.lng })
  }, [map, places, selectedPlaceId])
  return null
}

/** 목업과 같은 모양의 확대/축소/원래대로 버튼 */
function ZoomControls({
  bounds,
  padding,
}: {
  bounds: google.maps.LatLngBoundsLiteral | null
  padding: number
}) {
  const map = useMap()
  const step = (delta: number) => {
    if (!map) return
    map.setZoom((map.getZoom() ?? 10) + delta)
  }
  const reset = () => {
    if (!map) return
    if (bounds) map.fitBounds(bounds, padding)
    else map.setCenter(KOREA_CENTER)
  }

  return (
    <MapControl position={ControlPosition.RIGHT_TOP}>
      <div className="map__zoom gmap__zoom">
        <button type="button" aria-label="지도 확대" onClick={() => step(1)}>
          ＋
        </button>
        <button type="button" aria-label="지도 축소" onClick={() => step(-1)}>
          －
        </button>
        <button
          type="button"
          aria-label="전체 동선 보기"
          className="map__zoom-gear"
          onClick={reset}
          title="전체 동선이 보이게"
        >
          ⤢
        </button>
      </div>
    </MapControl>
  )
}
