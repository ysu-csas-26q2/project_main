import { Router } from 'express'
import { requireAuth } from '../auth.js'
import { isKoreaCoord } from '../ai/convert.js'
import { HttpError } from '../errors.js'
import { findDeparture, saveDeparture, type DepartureSettings } from './repo.js'

const ORIGIN_MAX = 100
const ADDRESS_MAX = 255
const PLACE_ID_MAX = 255

const str = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

function parseDeparture(body: unknown): DepartureSettings {
  const raw = (body ?? {}) as Record<string, unknown>
  const origin = str(raw.origin)
  if (!origin) throw new HttpError(400, 'VALIDATION', '출발지를 입력해 주세요.', 'origin')
  if (origin.length > ORIGIN_MAX)
    throw new HttpError(400, 'VALIDATION', `출발지는 ${ORIGIN_MAX}자 이하로 입력해 주세요.`, 'origin')

  const departure: DepartureSettings = { origin }

  /* originLocation 은 선택. 형식이 이상하면 버리지 않고 400 으로 알려 준다 */
  if (raw.originLocation !== undefined && raw.originLocation !== null) {
    const loc = raw.originLocation as Record<string, unknown>
    const address = str(loc.address)
    const placeId = str(loc.placeId)
    if (!address || address.length > ADDRESS_MAX || placeId.length > PLACE_ID_MAX) {
      throw new HttpError(400, 'VALIDATION', '출발지 주소 형식이 올바르지 않아요.', 'originLocation')
    }
    departure.originLocation = {
      placeId,
      name: origin,
      address,
      /* 국내 좌표만 받는다 (잘못된 값이면 좌표 없이 저장) */
      ...(isKoreaCoord(loc.lat, loc.lng) ? { lat: loc.lat, lng: loc.lng as number } : {}),
    }
  }

  return departure
}

export const settingsRouter = Router()
settingsRouter.use(requireAuth)

/** GET /api/settings/departure → { departure: DepartureSettings | null }  (저장한 적 없으면 null) */
settingsRouter.get('/departure', async (req, res, next) => {
  try {
    res.json({ departure: await findDeparture(req.userId!) })
  } catch (err) {
    next(err)
  }
})

/** PUT /api/settings/departure  { origin, originLocation? } → { departure } */
settingsRouter.put('/departure', async (req, res, next) => {
  try {
    const departure = parseDeparture(req.body)
    await saveDeparture(req.userId!, departure)
    res.json({ departure })
  } catch (err) {
    next(err)
  }
})
