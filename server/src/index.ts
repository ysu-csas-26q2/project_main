import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { checkAiConfig } from './ai/client.js'
import { aiRouter } from './ai/router.js'
import { authRouter } from './auth.js'
import { ensureSchema, pool } from './db.js'
import { env } from './env.js'
import { errorHandler } from './errors.js'
import { apiLimiter } from './rateLimit.js'
import { settingsRouter } from './settings/router.js'
import { tripsRouter } from './trips/router.js'

const app = express()

app.disable('x-powered-by')
app.set('trust proxy', env.trustProxy)
app.use(helmet())
app.use(cors({ origin: env.corsOrigins }))
app.use('/api', apiLimiter)
app.use(express.json({ limit: '64kb' }))

app.get('/api/health', (_req, res) => res.json({ ok: true }))
app.use('/api/auth', authRouter)
app.use('/api/trips', tripsRouter)
app.use('/api/ai', aiRouter)
app.use('/api/settings', settingsRouter)

app.use((_req, res) => {
  res.status(404).json({ code: 'NOT_FOUND', message: '요청한 경로를 찾을 수 없어요.' })
})
app.use(errorHandler)

async function main() {
  await ensureSchema()
  app.listen(env.port, () => {
    console.log(`[yeojeong-server] http://localhost:${env.port}`)
  })

  /* 키·모델을 기동 시 한 번 확인해 로그로 남긴다 (실패해도 서버는 계속 뜬다) */
  const ai = await checkAiConfig()
  if (ai.ok) console.log(`[yeojeong-server] AI 준비 완료 (model=${ai.model})`)
  else console.warn(`[yeojeong-server] AI 사용 불가 (model=${ai.model}): ${ai.error}`)
}

main().catch(async (err) => {
  console.error('[yeojeong-server] 기동 실패:', err)
  await pool.end().catch(() => undefined)
  process.exit(1)
})
