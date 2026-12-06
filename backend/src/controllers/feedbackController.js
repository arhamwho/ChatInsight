const mongoose = require('mongoose')
const { v4: uuidv4 } = require('uuid')
const Feedback = require('../models/Feedback')
const AppError = require('../utils/AppError')
const { CHANNELS } = require('../config/constants')
const {
  normalizeWhitespace,
  normalizeChannel,
  parseFeedbackDate,
  isIrrelevantFeedback,
} = require('../utils/textPreprocess')
const { parseIntQuery } = require('../middleware/validate')
const { analyzeAndSave } = require('../services/sentimentService')
const { ownerFilter } = require('../utils/tenant')

async function listFeedback(req, res) {
  const {
    search,
    sentiment,
    topic,
    channel,
    from,
    to,
    status,
    page = 1,
    limit = 20,
    sort = '-date',
  } = req.query

  const filter = { ...ownerFilter(req.user._id) }
  if (sentiment) filter.sentiment = sentiment
  if (topic) filter.topics = topic
  if (channel) filter.channel = channel
  if (status) filter.analysisStatus = status
  if (from || to) {
    filter.date = {}
    if (from) filter.date.$gte = new Date(from)
    if (to) filter.date.$lte = new Date(to)
  }
  if (search) {
    filter.$text = { $search: search }
  }

  const pageNum = Math.max(1, parseIntQuery(page, 1))
  const limitNum = Math.min(100, Math.max(1, parseIntQuery(limit, 20)))
  const skip = (pageNum - 1) * limitNum

  const [items, total] = await Promise.all([
    Feedback.find(filter).sort(sort).skip(skip).limit(limitNum).lean(),
    Feedback.countDocuments(filter),
  ])

  res.json({
    data: items,
    pagination: { page: pageNum, limit: limitNum, total, pages: Math.ceil(total / limitNum) },
  })
}

async function findOwned(req, id) {
  const owner = ownerFilter(req.user._id)
  let doc
  if (mongoose.Types.ObjectId.isValid(id)) {
    doc = await Feedback.findOne({ _id: id, ...owner })
  }
  if (!doc) doc = await Feedback.findOne({ feedbackId: id, ...owner })
  return doc
}

async function getFeedback(req, res) {
  const doc = await findOwned(req, req.params.id)
  if (!doc) throw new AppError('Feedback not found', 404)
  res.json(doc)
}

async function createFeedback(req, res) {
  const text = normalizeWhitespace(req.body.feedbackText || req.body.text || '')
  const channel = normalizeChannel(req.body.channel)
  const date = parseFeedbackDate(req.body.date) || new Date()
  const feedbackId = normalizeWhitespace(req.body.feedbackId || '') || `FB-${uuidv4().slice(0, 8)}`

  if (!text) throw new AppError('feedbackText is required', 400)
  if (isIrrelevantFeedback(text)) {
    throw new AppError('Feedback text is too short or irrelevant', 400)
  }
  if (!channel || !CHANNELS.includes(channel)) {
    throw new AppError(`channel must be one of: ${CHANNELS.join(', ')}`, 400)
  }

  const existing = await Feedback.findOne({ feedbackId, ...ownerFilter(req.user._id) })
  if (existing) throw new AppError('feedbackId already exists', 409)

  const doc = await Feedback.create({
    owner: req.user._id,
    feedbackId,
    feedbackText: text,
    date,
    channel,
    analysisStatus: 'pending',
    isDemo: false,
  })
  res.status(201).json(doc)
}

async function deleteFeedback(req, res) {
  const owner = ownerFilter(req.user._id)
  let doc
  if (mongoose.Types.ObjectId.isValid(req.params.id)) {
    doc = await Feedback.findOneAndDelete({ _id: req.params.id, ...owner })
  }
  if (!doc) doc = await Feedback.findOneAndDelete({ feedbackId: req.params.id, ...owner })
  if (!doc) throw new AppError('Feedback not found', 404)
  res.json({ success: true, deletedId: doc._id })
}

async function analyzeFeedbackRoute(req, res) {
  const force = req.body.force === true || req.query.force === 'true'
  const doc = await findOwned(req, req.params.id)
  if (!doc) throw new AppError('Feedback not found', 404)
  const updated = await analyzeAndSave(doc, { force })
  res.json(updated)
}

module.exports = {
  listFeedback,
  getFeedback,
  createFeedback,
  deleteFeedback,
  analyzeFeedbackRoute,
}
