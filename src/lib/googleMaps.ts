import type { MapPlace } from '@/types'

/* ------------------------------------------------------------------
 * Google Maps 설정 · 공용 헬퍼
 * ------------------------------------------------------------------ */

export const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? '').trim()

/** Advanced Marker 는 Map ID 가 있어야 한다. 개발용으로는 DEMO_MAP_ID 를 그대로 써도 된다. */
export const GOOGLE_MAPS_MAP_ID = (import.meta.env.VITE_GOOGLE_MAPS_MAP_ID ?? '').trim() || 'DEMO_MAP_ID'

/** 키가 없으면 지도는 SVG 목업으로, 출발지 입력은 일반 텍스트 필드로 동작한다. */
export const googleMapsEnabled = GOOGLE_MAPS_API_KEY.length > 0

/** 위도·경도가 확인된 장소 */
export type GeoPlace = MapPlace & { lat: number; lng: number }

export const hasGeo = (place: MapPlace): place is GeoPlace =>
  typeof place.lat === 'number' &&
  typeof place.lng === 'number' &&
  Number.isFinite(place.lat) &&
  Number.isFinite(place.lng)

/** 대한민국 대략 중심 (좌표가 하나도 없을 때의 기본 카메라) */
export const KOREA_CENTER = { lat: 36.35, lng: 127.8 }

/** 장소들을 모두 담는 경계. 장소가 하나면 그 주변을 조금 넓힌다. */
export function boundsOf(places: GeoPlace[]): google.maps.LatLngBoundsLiteral | null {
  if (places.length === 0) return null
  let north = -90
  let south = 90
  let east = -180
  let west = 180
  for (const p of places) {
    north = Math.max(north, p.lat)
    south = Math.min(south, p.lat)
    east = Math.max(east, p.lng)
    west = Math.min(west, p.lng)
  }
  /* 한 점이거나 너무 좁으면 최소 약 1.5km 폭을 보장 */
  const MIN = 0.015
  if (north - south < MIN) {
    north += MIN / 2
    south -= MIN / 2
  }
  if (east - west < MIN) {
    east += MIN / 2
    west -= MIN / 2
  }
  return { north, south, east, west }
}

/** CSS 변수 값을 실제 색상 문자열로 (구글 지도 옵션은 CSS 변수를 못 읽는다) */
export function cssColor(variable: string, fallback: string): string {
  if (typeof document === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement).getPropertyValue(variable).trim()
  return value || fallback
}
