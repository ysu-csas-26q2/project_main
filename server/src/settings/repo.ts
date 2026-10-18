import { pool, type UserSettingsRow } from '../db.js'

/** 프론트 `PlaceLocation` 과 같은 형태 */
export interface OriginLocation {
  placeId: string
  name: string
  address: string
  lat?: number
  lng?: number
}

/** 프론트 `DepartureSettings` 중 서버에 저장하는 부분 */
export interface DepartureSettings {
  origin: string
  originLocation?: OriginLocation
}

export function toDeparture(row: UserSettingsRow): DepartureSettings {
  const departure: DepartureSettings = { origin: row.origin }
  if (row.origin_address) {
    departure.originLocation = {
      placeId: row.origin_place_id ?? '',
      name: row.origin,
      address: row.origin_address,
      ...(row.origin_lat !== null && row.origin_lng !== null
        ? { lat: row.origin_lat, lng: row.origin_lng }
        : {}),
    }
  }
  return departure
}

export async function findDeparture(userId: string): Promise<DepartureSettings | null> {
  const rows = await pool.query<UserSettingsRow[]>(
    'SELECT * FROM user_settings WHERE user_id = ? LIMIT 1',
    [userId],
  )
  return rows[0] ? toDeparture(rows[0]) : null
}

export async function saveDeparture(userId: string, departure: DepartureSettings): Promise<void> {
  const loc = departure.originLocation
  await pool.query(
    `INSERT INTO user_settings (user_id, origin, origin_address, origin_place_id, origin_lat, origin_lng)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       origin = VALUES(origin),
       origin_address = VALUES(origin_address),
       origin_place_id = VALUES(origin_place_id),
       origin_lat = VALUES(origin_lat),
       origin_lng = VALUES(origin_lng)`,
    [
      userId,
      departure.origin,
      loc?.address ?? null,
      loc?.placeId || null,
      loc?.lat ?? null,
      loc?.lng ?? null,
    ],
  )
}
