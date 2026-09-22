import { useMemo, useState } from 'react'
import type { MapPlace } from '@/types'
import './MapCanvas.css'

export interface MapCanvasProps {
  /** 지도에 표시할 장소 (순서대로 선으로 이어진다) */
  places: MapPlace[]
  /** 지도 좌상단 라벨 */
  regionLabel: string
  /** 줌/스케일 컨트롤 노출 여부 */
  controls?: boolean
  /** 축소형(타임라인 사이드 미니맵) */
  compact?: boolean
  selectedPlaceId?: string | null
  onSelectPlace?: (placeId: string) => void
}

/**
 * 부산 지도 목업.
 * 실제 지도 SDK(카카오/네이버)로 교체할 때는 이 컴포넌트만 바꾸면 되도록
 * 좌표는 0~100 비율로만 받는다.
 */
export function MapCanvas({
  places,
  regionLabel,
  controls = true,
  compact = false,
  selectedPlaceId = null,
  onSelectPlace,
}: MapCanvasProps) {
  const [zoom, setZoom] = useState(1)
  const [hoveredId, setHoveredId] = useState<string | null>(null)

  const polyline = useMemo(
    () => places.map((p) => `${p.x},${p.y}`).join(' '),
    [places],
  )

  const clampZoom = (next: number) => Math.min(2.2, Math.max(1, Number(next.toFixed(2))))

  return (
    <div className={`map ${compact ? 'map--compact' : ''}`}>
      {/* --- 배경 (해안선 · 시가지) --- */}
      <svg
        className="map__bg"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <rect x="0" y="0" width="100" height="100" fill="var(--map-water)" />
        <path
          d="M0,0 H100 V22 C86,26 78,32 72,42 C66,52 58,56 52,66 C48,73 40,74 34,80 C28,86 20,88 10,92 L0,96 Z"
          fill="var(--map-land)"
        />
        <path
          d="M56,88 C62,82 70,80 76,74 C84,66 92,62 100,60 V100 H50 Z"
          fill="var(--map-land)"
          opacity="0.85"
        />
        {/* 강 · 간선도로 느낌의 실선 */}
        <path
          d="M12,4 C24,18 32,26 38,44 C42,56 36,68 28,78"
          fill="none"
          stroke="var(--map-water)"
          strokeWidth="2.2"
          opacity="0.8"
        />
        <path
          d="M0,40 C22,36 40,38 58,30 C74,23 88,20 100,18"
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="0.8"
        />
      </svg>

      {/* --- 줌 가능한 레이어 --- */}
      <div className="map__layer" style={{ transform: `scale(${zoom})` }}>
        <svg
          className="map__routes"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <polyline
            className="map__route-halo"
            points={polyline}
            vectorEffect="non-scaling-stroke"
          />
          <polyline
            className="map__route-line"
            points={polyline}
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <ul className="map__pins">
          {places.map((place) => {
            const active = place.id === selectedPlaceId || place.id === hoveredId
            /* 클릭 핸들러가 없으면 (미니맵·이미지 미리보기) 버튼이 아닌 라벨로 그린다 */
            const PinTag = onSelectPlace ? 'button' : 'span'
            return (
              <li
                key={place.id}
                className="map__pin-slot"
                style={{ left: `${place.x}%`, top: `${place.y}%` }}
              >
                <PinTag
                  {...(onSelectPlace
                    ? {
                        type: 'button' as const,
                        onClick: () => onSelectPlace(place.id),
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
              </li>
            )
          })}
        </ul>
      </div>

      {/* --- 오버레이 --- */}
      <div className="map__region">
        <span aria-hidden="true">🇰🇷</span> {regionLabel}
      </div>

      {controls && (
        <>
          <div className="map__zoom">
            <button
              type="button"
              aria-label="지도 확대"
              onClick={() => setZoom((z) => clampZoom(z + 0.2))}
              disabled={zoom >= 2.2}
            >
              ＋
            </button>
            <button
              type="button"
              aria-label="지도 축소"
              onClick={() => setZoom((z) => clampZoom(z - 0.2))}
              disabled={zoom <= 1}
            >
              －
            </button>
            <button
              type="button"
              aria-label="지도 설정"
              className="map__zoom-gear"
              onClick={() => setZoom(1)}
              title="원래 배율로"
            >
              ⚙
            </button>
          </div>

          <div className="map__scale" aria-hidden="true">
            <span className="map__scale-bar" />
            <span>{(5 / zoom).toFixed(1)} km</span>
          </div>
        </>
      )}
    </div>
  )
}
