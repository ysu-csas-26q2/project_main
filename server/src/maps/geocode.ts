import { env } from '../env.js'
import { isKoreaCoord, type ClientPlace } from '../ai/convert.js'

/**
 * AI 가 추정한 장소 좌표를 Google Maps Platform 으로 보정한다.
 *
 * 1순위: Places API (New) Text Search — POI 이름("해운대해수욕장") 검색에 강하고,
 *        AI 추정 좌표를 locationBias 로 넘기면 동명이소(同名異所)를 걸러 준다.
 * 2순위: Geocoding API — Places 가 꺼져 있거나 실패했을 때.
 * 둘 다 실패하면 AI 추정값을 그대로 둔다 (핀은 찍히되 정확도만 떨어짐).
 *
 * 결과는 프로세스 메모리에 캐시한다. 일정을 수정할 때마다 같은 장소가 다시 내려오므로
 * 호출 수를 크게 줄여 준다.
 */

export interface GeoPoint {
  lat: number
  lng: number
  address?: string
}

const cache = new Map<string, GeoPoint | null>()
const MAX_CACHE = 2000

const cacheKey = (name: string, region: string) => `${region}|${name}`.toLowerCase()

function remember(key: string, value: GeoPoint | null) {
  if (cache.size >= MAX_CACHE) {
    /* 가장 오래된 항목부터 제거 (Map 은 삽입 순서를 유지) */
    const first = cache.keys().next().value
    if (first !== undefined) cache.delete(first)
  }
  cache.set(key, value)
}

export const geocodingEnabled = () => env.maps.apiKey.length > 0

/* ----------------------------- Places API (New) ----------------------------- */

interface PlacesTextSearchResponse {
  places?: {
    location?: { latitude: number; longitude: number }
    formattedAddress?: string
    displayName?: { text: string }
  }[]
  error?: { message?: string; status?: string }
}

async function searchPlace(
  query: string,
  bias: { lat: number; lng: number } | null,
  signal: AbortSignal,
): Promise<GeoPoint | null> {
  const body: Record<string, unknown> = {
    textQuery: query,
    languageCode: 'ko',
    regionCode: 'KR',
    pageSize: 1,
  }
  if (bias) {
    /* AI 추정 위치 반경 30km 를 우선. 완전히 틀린 경우를 대비해 restriction 이 아닌 bias 를 쓴다. */
    body.locationBias = {
      circle: { center: { latitude: bias.lat, longitude: bias.lng }, radius: 30_000 },
    }
  }

  const res = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    signal,
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': env.maps.apiKey,
      'X-Goog-FieldMask': 'places.location,places.formattedAddress,places.displayName',
    },
    body: JSON.stringify(body),
  })

  const data = (await res.json().catch(() => ({}))) as PlacesTextSearchResponse
  if (!res.ok) {
    throw new Error(`Places ${res.status}: ${data.error?.message ?? data.error?.status ?? 'unknown'}`)
  }

  const first = data.places?.[0]
  if (!first?.location) return null
  const { latitude, longitude } = first.location
  if (!isKoreaCoord(latitude, longitude)) return null
  return { lat: latitude, lng: longitude, address: first.formattedAddress }
}

/* ----------------------------- Geocoding API ----------------------------- */

interface GeocodeResponse {
  status: string
  error_message?: string
  results?: {
    geometry?: { location?: { lat: number; lng: number } }
    formatted_address?: string
  }[]
}

async function geocodeAddress(query: string, signal: AbortSignal): Promise<GeoPoint | null> {
  const params = new URLSearchParams({
    address: query,
    region: 'kr',
    language: 'ko',
    components: 'country:KR',
    key: env.maps.apiKey,
  })
  const res = await fetch(`https://maps.googleapis.com/maps/api/geocode/json?${params}`, { signal })
  const data = (await res.json().catch(() => ({ status: 'PARSE_ERROR' }))) as GeocodeResponse

  if (data.status === 'ZERO_RESULTS') return null
  if (data.status !== 'OK') {
    throw new Error(`Geocoding ${data.status}: ${data.error_message ?? ''}`.trim())
  }

  const loc = data.results?.[0]?.geometry?.location
  if (!loc || !isKoreaCoord(loc.lat, loc.lng)) return null
  return { lat: loc.lat, lng: loc.lng, address: data.results?.[0]?.formatted_address }
}

/* ----------------------------- 공개 API ----------------------------- */

/**
 * 장소 이름 하나를 좌표로. `region` 은 여행 목적지('부산')로, 검색어에 붙여 범위를 좁힌다.
 * 실패(네트워크·쿼터·미설정)하면 null 을 돌려주고 예외는 던지지 않는다.
 */
export async function geocodePlace(
  name: string,
  region: string,
  hint: { lat: number; lng: number } | null = null,
): Promise<GeoPoint | null> {
  if (!geocodingEnabled()) return null

  const key = cacheKey(name, region)
  if (cache.has(key)) return cache.get(key) ?? null

  /* 이름에 지역명이 이미 들어 있으면 중복해서 붙이지 않는다 */
  const query = name.includes(region) ? name : `${name} ${region}`.trim()
  const signal = AbortSignal.timeout(env.maps.timeoutMs)

  let result: GeoPoint | null = null
  try {
    result = await searchPlace(query, hint, signal)
  } catch (err) {
    console.warn(`[maps] Places 검색 실패 (${query}):`, err instanceof Error ? err.message : err)
    try {
      result = await geocodeAddress(query, AbortSignal.timeout(env.maps.timeoutMs))
    } catch (err2) {
      console.warn(`[maps] Geocoding 실패 (${query}):`, err2 instanceof Error ? err2.message : err2)
    }
  }

  /* 실패(null)도 캐시해 같은 요청을 반복하지 않는다. 쿼터 문제라면 재기동으로 풀린다. */
  remember(key, result)
  return result
}

/**
 * 일정의 모든 장소를 병렬로 보정한다.
 * `previous` 에 같은 이름의 장소가 이미 보정돼 있으면(address 존재) API 호출 없이 재사용한다.
 */
export async function geocodePlaces(
  places: ClientPlace[],
  region: string,
  previous: ClientPlace[] = [],
): Promise<ClientPlace[]> {
  if (!geocodingEnabled() || places.length === 0) return places

  const known = new Map(
    previous
      .filter((p) => p.address && isKoreaCoord(p.lat, p.lng))
      .map((p) => [p.name, { lat: p.lat!, lng: p.lng!, address: p.address }]),
  )

  return Promise.all(
    places.map(async (place) => {
      const reused = known.get(place.name)
      if (reused) return { ...place, ...reused }

      const hint = isKoreaCoord(place.lat, place.lng) ? { lat: place.lat, lng: place.lng as number } : null
      const geo = await geocodePlace(place.name, region, hint)
      return geo ? { ...place, lat: geo.lat, lng: geo.lng, address: geo.address } : place
    }),
  )
}
