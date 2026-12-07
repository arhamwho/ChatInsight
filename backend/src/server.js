require('dotenv').config()

const express = require('express')
const cors = require('cors')
const helmet = require('helmet')
const morgan = require('morgan')
const rateLimit = require('express-rate-limit')

const { connectDB } = require('./config/db')
const routes = require('./routes')
const errorHandler = require('./middleware/errorHandler')
const logger = require('./utils/logger')
const Feedback = require('./models/Feedback')
const { migrateTenancy } = require('./utils/migrateTenancy')

const app = express()
const PORT = process.env.PORT || 5001

app.use(helmet())

const allowedOrigins = (process.env.FRONTEND_ORIGIN || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow non-browser clients and local tools (no Origin header).
      if (!origin) return callback(null, true)
      if (allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
        return callback(null, true)
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`))
    },
    credentials: true,
  }),
)

app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))
app.use(express.json({ limit: '2mb' }))

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 2000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Wait a minute and try again.' },
  skip: (req) => /\/health\/?$/.test(req.originalUrl || ''),
})
app.use('/api', apiLimiter)

app.use('/api', routes)

app.get('/', (_req, res) => {
  res.type('html').send(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"/><title>ChatInsight API</title>
<style>body{font-family:system-ui,sans-serif;max-width:40rem;margin:4rem auto;padding:0 1.5rem;color:#111827;line-height:1.5}
a{color:#2a56d4;font-weight:600}</style></head><body>
<h1>ChatInsight API</h1>
<p>This host serves the backend only.</p>
<p>Open the app: <a href="https://chatinsight-ivory.vercel.app">https://chatinsight-ivory.vercel.app</a></p>
<p>Health check: <a href="/api/health">/api/health</a></p>
</body></html>`)
})

app.get('/api', (_req, res) => {
  res.json({
    message: 'ChatInsight API',
    app: 'https://chatinsight-ivory.vercel.app',
    health: '/api/health',
  })
})

app.use(errorHandler)

async function maybeSeed() {
  if (process.env.SEED_ON_START !== 'true') return
  const count = await Feedback.countDocuments()
  if (count > 0) {
    logger.info(`Skipping seed: ${count} feedback records already exist`)
    return
  }
  logger.info('SEED_ON_START=true and empty database — running demo seed...')
  const { seedDemo } = require('./data/seedDemo')
  await seedDemo({ silent: true })
}

async function start() {
  await connectDB()
  await migrateTenancy()
  await maybeSeed()
  app.listen(PORT, '0.0.0.0', () => {
    logger.info(`ChatInsight API listening on port ${PORT}`)
  })
}

start().catch((err) => {
  logger.error('Failed to start server:', err)
  process.exit(1)
})

module.exports = app