import { Router } from 'express'
import { requireAuth } from '../auth.js'
import { HttpError } from '../errors.js'
import {
  deleteTrip,
  findTrip,
  listMessages,
  listTrips,
  setBookmarked,
  switchToSavedCourse,
  toChatMessage,
  toSummary,
  tripDataOf,
} from './repo.js'

export const tripsRouter = Router()
tripsRouter.use(requireAuth)

const NOT_FOUND = () => new HttpError(404, 'TRIP_NOT_FOUND', '여행을 찾을 수 없어요.')

/** GET /api/trips → { trips: TripSummary[] }  (최근 수정 순) */
tripsRouter.get('/', async (req, res, next) => {
  try {
    const rows = await listTrips(req.userId!)
    res.json({ trips: rows.map(toSummary) })
  } catch (err) {
    next(err)
  }
})

/** GET /api/trips/:id → { summary, trip: Trip | null, messages: ChatMessage[] } */
tripsRouter.get('/:id', async (req, res, next) => {
  try {
    const row = await findTrip(req.userId!, req.params.id)
    if (!row) throw NOT_FOUND()
    const messages = await listMessages(row.id)
    res.json({
      summary: toSummary(row),
      trip: tripDataOf(row),
      messages: messages.map(toChatMessage),
    })
  } catch (err) {
    next(err)
  }
})

/** PATCH /api/trips/:id  { bookmarked: boolean } → { summary } */
tripsRouter.patch('/:id', async (req, res, next) => {
  try {
    const row = await findTrip(req.userId!, req.params.id)
    if (!row) throw NOT_FOUND()

    const body = (req.body ?? {}) as Record<string, unknown>
    if (typeof body.bookmarked !== 'boolean') {
      throw new HttpError(400, 'VALIDATION', 'bookmarked 값이 필요해요.')
    }

    await setBookmarked(row.id, body.bookmarked)
    const updated = await findTrip(req.userId!, row.id)
    res.json({ summary: toSummary(updated ?? row) })
  } catch (err) {
    next(err)
  }
})

/**
 * PUT /api/trips/:id/course  { courseId } → { trip: Trip | null, summary }
 * 이미 만들어 둔 코스면 그 일정으로 바꿔 돌려준다. 아직 없으면 trip 이 null 이고 아무것도 바꾸지 않는다
 * (프론트가 AI 에게 그 코스로 일정을 짜 달라고 요청한다).
 */
tripsRouter.put('/:id/course', async (req, res, next) => {
  try {
    const row = await findTrip(req.userId!, req.params.id)
    if (!row) throw NOT_FOUND()

    const body = (req.body ?? {}) as Record<string, unknown>
    if (typeof body.courseId !== 'string' || !body.courseId) {
      throw new HttpError(400, 'VALIDATION', 'courseId 값이 필요해요.')
    }

    const trip = await switchToSavedCourse(row, body.courseId)
    const updated = trip ? await findTrip(req.userId!, row.id) : row
    res.json({ trip, summary: toSummary(updated ?? row) })
  } catch (err) {
    next(err)
  }
})

/** DELETE /api/trips/:id → 204  (대화도 함께 삭제) */
tripsRouter.delete('/:id', async (req, res, next) => {
  try {
    const row = await findTrip(req.userId!, req.params.id)
    if (!row) throw NOT_FOUND()
    await deleteTrip(row.id)
    res.status(204).end()
  } catch (err) {
    next(err)
  }
})
