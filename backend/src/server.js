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

const app = express()
const PORT = process.env.PORT || 5001

app.use(helmet())
app.use(cors())
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'))
app.use(express.json({ limit: '2mb' }))

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
})
app.use('/api', apiLimiter)

app.use('/api', routes)

app.get('/api', (_req, res) => {
  res.json({
    message: 'ChatInsight API',
    docs: 'See README for endpoint list',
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
  await maybeSeed()
  app.listen(PORT, () => {
    logger.info(`ChatInsight API listening on http://localhost:${PORT}`)
  })
}

start().catch((err) => {
  logger.error('Failed to start server:', err)
  process.exit(1)
})

module.exports = app