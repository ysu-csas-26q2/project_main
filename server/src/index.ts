import cors from 'cors'
import express from 'express'
import { aiRouter } from './ai/router.js'
import { authRouter } from './auth.js'
import { ensureSchema, pool } from './db.js'
import { env } from './env.js'
import { errorHandler } from './errors.js'
import { tripsRouter } from './trips/router.js'

const app = express()

app.disable('x-powered-by')
app.use(cors({ origin: env.corsOrigins }))
app.use(express.json({ limit: '64kb' }))

app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.use('/api/auth', authRouter)
app.use('/api/trips', tripsRouter)
app.use('/api/ai', aiRouter)

if (!env.ai.apiKey) {
  console.warn('[yeojeong-server] ANTHROPIC_API_KEY 가 없어 AI 채팅은 503 을 돌려줍니다.')
}

app.use((_req, res) => {
  res.status(404).json({ code: 'NOT_FOUND', message: '요청한 경로를 찾을 수 없어요.' })
})
app.use(errorHandler)

async function main() {
  await ensureSchema()
  app.listen(env.port, () => {
    console.log(`[yeojeong-server] http://localhost:${env.port}`)
  })
}

main().catch(async (err) => {
  console.error('[yeojeong-server] 기동 실패:', err)
  await pool.end().catch(() => undefined)
  process.exit(1)
})
