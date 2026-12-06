require('dotenv').config()

const bcrypt = require('bcryptjs')
const { v4: uuidv4 } = require('uuid')
const { connectDB, disconnectDB } = require('../config/db')
const User = require('../models/User')
const Feedback = require('../models/Feedback')
const { CHANNELS, TOPICS, SENTIMENTS } = require('../config/constants')
const logger = require('../utils/logger')

const TEMPLATES = {
  Positive: [
    'Absolutely love the {product}! Quality exceeded expectations and {channel_detail}.',
    'Five stars — fast delivery, great packaging, and the item matches the photos perfectly.',
    'Customer support resolved my question in minutes. Will order again.',
    'Best price I found online and checkout on the website was smooth.',
    'Product arrived early and works flawlessly. Highly recommend this store.',
  ],
  Negative: [
    'Terrible experience — {product} arrived damaged and nobody helped with a refund.',
    'Delivery was two weeks late with no tracking updates. Unacceptable.',
    'Website kept crashing at payment and I was charged twice.',
    'Support agent was rude and closed my ticket without resolving the issue.',
    'Not worth the price; cheap materials and missing parts in the box.',
  ],
  Neutral: [
    'Product is okay for the price. Delivery was average, nothing special.',
    'Mixed feelings — good design but sizing chart on the website was confusing.',
    'Refund took longer than promised but eventually received it.',
    'Item was out of stock initially but restocked after a week.',
    'Packaging was fine; product works as described but nothing stood out.',
  ],
}

const PRODUCTS = [
  'wireless earbuds',
  'running shoes',
  'kitchen blender',
  'office chair',
  'smart watch',
  'yoga mat',
  'laptop stand',
  'ceramic mug set',
]

const CHANNEL_DETAILS = {
  Email: 'your team replied promptly via email',
  'Website Reviews': 'I left this review on your product page',
  'Live Chat': 'the live chat agent was helpful',
  'Social Media': 'I tagged your brand on social media',
  'Customer Support': 'the helpline answered after a short wait',
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)]
}

function randomDate(monthsBack = 18) {
  const now = new Date()
  const start = new Date(now)
  start.setMonth(start.getMonth() - monthsBack)
  const ts = start.getTime() + Math.random() * (now.getTime() - start.getTime())
  return new Date(ts)
}

function labelForSentiment(sentiment) {
  const topicPool = [...TOPICS]
  const topics = [pick(topicPool)]
  if (Math.random() > 0.5) topics.push(pick(topicPool))

  const positiveAspects =
    sentiment === 'Positive'
      ? [pick(['Great quality', 'Fast shipping', 'Helpful support', 'Fair pricing'])]
      : sentiment === 'Neutral'
        ? [pick(['Acceptable quality', 'Average delivery'])]
        : []

  const negativeAspects =
    sentiment === 'Negative'
      ? [pick(['Damaged item', 'Late delivery', 'Poor support', 'Overpriced', 'Payment issue'])]
      : sentiment === 'Neutral'
        ? [pick(['Slow support', 'Website issues'])]
        : []

  return {
    sentiment,
    confidence: 0.72 + Math.random() * 0.25,
    topics: [...new Set(topics)].filter((t) => TOPICS.includes(t)),
    positiveAspects,
    negativeAspects,
    explanation: `Demo-labeled ${sentiment.toLowerCase()} feedback (not Gemini-analyzed).`,
    analysisStatus: 'completed',
    analysisSource: 'demo',
    isDemo: true,
  }
}

function buildText(sentiment) {
  const template = pick(TEMPLATES[sentiment])
  const channel = pick(CHANNELS)
  return template
    .replace('{product}', pick(PRODUCTS))
    .replace('{channel_detail}', CHANNEL_DETAILS[channel])
    .replace('{channel}', channel)
}

async function ensureAdmin() {
  const email = 'admin@chatinsight.local'
  const existing = await User.findOne({ email })
  if (existing) return existing
  const passwordHash = await bcrypt.hash('Admin@123', 12)
  return User.create({
    name: 'ChatInsight Admin',
    email,
    passwordHash,
    role: 'admin',
  })
}

async function seedDemo({ silent = false } = {}) {
  const log = silent ? () => {} : logger.info.bind(logger)

  const admin = await ensureAdmin()

  const existing = await Feedback.countDocuments({ owner: admin._id })
  if (existing > 0 && !process.env.FORCE_SEED) {
    log(`Admin already has ${existing} feedback rows. Set FORCE_SEED=true to re-seed.`)
    return { skipped: true, existing }
  }

  if (existing > 0 && process.env.FORCE_SEED === 'true') {
    await Feedback.deleteMany({ owner: admin._id })
    log('Cleared admin feedback for FORCE_SEED')
  }

  const docs = []
  const seenIds = new Set()
  const target = 1000

  for (let i = 0; i < target; i++) {
    const sentimentRoll = Math.random()
    const sentiment =
      sentimentRoll < 0.42 ? 'Positive' : sentimentRoll < 0.72 ? 'Neutral' : 'Negative'
    const channel = pick(CHANNELS)
    const date = randomDate(18)
    const text = buildText(sentiment)
    let feedbackId = `DEMO-${String(i + 1).padStart(5, '0')}`

  if (i < 20) {
      feedbackId = `DEMO-DUP-${String(i % 5).padStart(3, '0')}`
      if (seenIds.has(feedbackId)) continue
    }
    seenIds.add(feedbackId)

    const isPending = i >= target - 50

    const base = {
      owner: admin._id,
      feedbackId,
      feedbackText: text,
      date,
      channel,
      isDemo: true,
    }

    if (isPending) {
      docs.push({
        ...base,
        analysisStatus: 'pending',
        analysisSource: null,
        sentiment: null,
        confidence: null,
        topics: [],
        positiveAspects: [],
        negativeAspects: [],
        explanation: '',
      })
    } else {
      docs.push({ ...base, ...labelForSentiment(sentiment) })
    }
  }

  const invalidShort = ['ok', 'bad', 'n/a', 'test', '???', 'fine', 'no', 'x', 'thanks', '--', '...', 'meh', 'idk', 'lol']
  for (let j = 0; j < invalidShort.length; j++) {
    docs.push({
      owner: admin._id,
      feedbackId: `DEMO-INVALID-${j + 1}`,
      feedbackText: invalidShort[j],
      date: randomDate(6),
      channel: pick(CHANNELS),
      ...labelForSentiment('Neutral'),
      explanation: 'Demo invalid/short record for preprocessing demos.',
    })
  }

  const CHUNK = 250
  for (let i = 0; i < docs.length; i += CHUNK) {
    await Feedback.insertMany(docs.slice(i, i + CHUNK), { ordered: false })
  }

  const total = await Feedback.countDocuments({ owner: admin._id })
  const pending = await Feedback.countDocuments({ owner: admin._id, analysisStatus: 'pending' })
  const completedDemo = await Feedback.countDocuments({
    owner: admin._id,
    analysisSource: 'demo',
    analysisStatus: 'completed',
  })

  log(`Seed complete: ${total} feedback (${completedDemo} demo-labeled, ${pending} pending for Gemini)`)
  return { total, pending, completedDemo }
}

if (require.main === module) {
  connectDB()
    .then(() => seedDemo())
    .then(() => disconnectDB())
    .then(() => process.exit(0))
    .catch((err) => {
      logger.error(err)
      process.exit(1)
    })
}

module.exports = { seedDemo }