const mongoose = require('mongoose')
const Feedback = require('../models/Feedback')
const AppError = require('../utils/AppError')
const { analyzeAndSave } = require('../services/sentimentService')
const { processBatchAnalysis } = require('../services/jobProcessor')
const { generateInsights } = require('../services/geminiService')
const { isGeminiConfigured } = require('../config/gemini')
const {
  getOverview,
  getTopicBreakdown,
  getSentimentBreakdown,
} = require('../services/analyticsService')
const { ownerFilter, withOwner } = require('../utils/tenant')

async function analyzeOne(req, res) {
  const { feedbackId, text } = req.body
  if (!feedbackId && !text) {
    throw new AppError('Provide feedbackId or text', 400)
  }

  if (text) {
    if (!isGeminiConfigured()) {
      throw new AppError(
        'Gemini API is not configured. Set GEMINI_API_KEY to analyze text.',
        503,
        'GEMINI_NOT_CONFIGURED',
      )
    }
    const { analyzeFeedback } = require('../services/geminiService')
    const result = await analyzeFeedback(text)
    return res.json({ analysis: result, analysisSource: 'gemini' })
  }

  const owner = ownerFilter(req.user._id)
  let doc = await Feedback.findOne({ feedbackId, ...owner })
  if (!doc && mongoose.Types.ObjectId.isValid(feedbackId)) {
    doc = await Feedback.findOne({ _id: feedbackId, ...owner })
  }
  if (!doc) throw new AppError('Feedback not found', 404)

  const updated = await analyzeAndSave(doc, { force: true })
  res.json(updated)
}

async function analyzeBatch(req, res) {
  const { limit, jobId } = req.body
  const result = await processBatchAnalysis({
    limit,
    jobId: jobId || req.body.existingJobId,
    ownerId: req.user._id,
  })
  res.json(result)
}

async function generateInsightsRoute(req, res) {
  if (!isGeminiConfigured()) {
    throw new AppError(
      'Gemini API is not configured. Set GEMINI_API_KEY to generate insights.',
      503,
      'GEMINI_NOT_CONFIGURED',
    )
  }

  const { from, to, channel, range } = req.body
  const ownerId = req.user._id
  const [overview, topicsData, sentimentData] = await Promise.all([
    getOverview({ from, to, channel, range, ownerId }),
    getTopicBreakdown({ from, to, channel, range, ownerId }),
    getSentimentBreakdown({ from, to, channel, range, ownerId }),
  ])

  const examples = await Feedback.find(
    withOwner(
      {
        analysisStatus: 'completed',
        ...(channel ? { channel } : {}),
        ...(from || to
          ? {
              date: {
                ...(from ? { $gte: new Date(from) } : {}),
                ...(to ? { $lte: new Date(to) } : {}),
              },
            }
          : {}),
      },
      ownerId,
    ),
  )
    .sort({ date: -1 })
    .limit(8)
    .select('feedbackText sentiment topics channel analysisSource')
    .lean()

  const stats = {
    overview,
    sentiment: sentimentData.breakdown,
    topics: topicsData.topics,
  }

  const insights = await generateInsights({
    stats,
    examples: examples.map((e) => ({
      text: e.feedbackText,
      sentiment: e.sentiment,
      topics: e.topics,
      channel: e.channel,
      analysisSource: e.analysisSource,
    })),
  })

  res.json({
    stats,
    insights,
    disclaimer: 'Insights derived only from provided aggregates and samples.',
  })
}

module.exports = { analyzeOne, analyzeBatch, generateInsightsRoute }
