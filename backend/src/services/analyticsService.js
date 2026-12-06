const Feedback = require('../models/Feedback')
const { buildDateMatch } = require('./topicService')
const { CHANNELS, SENTIMENTS, TOPICS } = require('../config/constants')
const { withOwner } = require('../utils/tenant')

function resolveRange(range, from, to) {
  const now = new Date()
  if (from || to) {
    return { from: from ? new Date(from) : null, to: to ? new Date(to) : null }
  }
  const map = {
    '7d': 7,
    '30d': 30,
    '90d': 90,
    '180d': 180,
    '365d': 365,
  }
  const days = map[range] || 90
  const start = new Date(now)
  start.setDate(start.getDate() - days)
  return { from: start, to: now }
}

function dateFilter(from, to) {
  return buildDateMatch(from, to)
}

async function getOverview({ range, from, to, channel, ownerId } = {}) {
  const { from: f, to: t } = resolveRange(range, from, to)
  const match = withOwner({ ...dateFilter(f, t) }, ownerId)
  if (channel) match.channel = channel

  const [totals, sentimentRows, analyzedCount, pendingCount] = await Promise.all([
    Feedback.countDocuments(match),
    Feedback.aggregate([
      { $match: { ...match, analysisStatus: 'completed' } },
      { $group: { _id: '$sentiment', count: { $sum: 1 } } },
    ]),
    Feedback.countDocuments({ ...match, analysisStatus: 'completed' }),
    Feedback.countDocuments({ ...match, analysisStatus: 'pending' }),
  ])

  const sentiment = Object.fromEntries(SENTIMENTS.map((s) => [s, 0]))
  for (const row of sentimentRows) {
    if (row._id) sentiment[row._id] = row.count
  }

  const completed = analyzedCount || 1
  const positivePct = Math.round((sentiment.Positive / completed) * 1000) / 10
  const negativePct = Math.round((sentiment.Negative / completed) * 1000) / 10
  const neutralPct = Math.round((sentiment.Neutral / completed) * 1000) / 10

  const [negativeTopicRows, positiveTopicRows, complaintSamples, sourceRows] = await Promise.all([
    Feedback.aggregate([
      { $match: { ...match, analysisStatus: 'completed', sentiment: 'Negative' } },
      { $unwind: '$topics' },
      { $group: { _id: '$topics', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 8 },
    ]),
    Feedback.aggregate([
      { $match: { ...match, analysisStatus: 'completed', sentiment: 'Positive' } },
      { $unwind: '$topics' },
      { $group: { _id: '$topics', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
    Feedback.find({ ...match, analysisStatus: 'completed', sentiment: 'Negative' })
      .sort({ date: -1 })
      .limit(5)
      .select('feedbackId feedbackText topics channel date analysisSource isDemo')
      .lean(),
    Feedback.aggregate([
      { $match: { ...match, analysisStatus: 'completed' } },
      { $group: { _id: '$analysisSource', count: { $sum: 1 } } },
    ]),
  ])

  const sourceBreakdown = { demo: 0, gemini: 0, other: 0 }
  for (const row of sourceRows) {
    if (row._id === 'demo') sourceBreakdown.demo = row.count
    else if (row._id === 'gemini') sourceBreakdown.gemini = row.count
    else sourceBreakdown.other += row.count
  }

  return {
    totalFeedback: totals,
    analyzed: analyzedCount,
    pendingAnalysis: pendingCount,
    sentiment,
    positivePct,
    negativePct,
    neutralPct,
    topicsTracked: TOPICS.length,
    commonComplaints: negativeTopicRows.map((r) => ({ topic: r._id, count: r.count })),
    positiveHighlights: positiveTopicRows.map((r) => ({ topic: r._id, count: r.count })),
    complaintSamples,
    sourceBreakdown,
    dateRange: { from: f, to: t },
  }
}

async function getSentimentBreakdown({ range, from, to, channel, ownerId } = {}) {
  const { from: f, to: t } = resolveRange(range, from, to)
  const match = withOwner({ analysisStatus: 'completed', ...dateFilter(f, t) }, ownerId)
  if (channel) match.channel = channel

  const rows = await Feedback.aggregate([
    { $match: match },
    { $group: { _id: '$sentiment', count: { $sum: 1 } } },
  ])

  const breakdown = Object.fromEntries(SENTIMENTS.map((s) => [s, 0]))
  for (const row of rows) {
    if (row._id) breakdown[row._id] = row.count
  }
  const total = Object.values(breakdown).reduce((a, b) => a + b, 0)
  return { breakdown, total, dateRange: { from: f, to: t } }
}

async function getTopicBreakdown({ range, from, to, channel, sentiment, ownerId } = {}) {
  const { from: f, to: t } = resolveRange(range, from, to)
  const match = withOwner({ analysisStatus: 'completed', ...dateFilter(f, t) }, ownerId)
  if (channel) match.channel = channel
  if (sentiment) match.sentiment = sentiment

  const rows = await Feedback.aggregate([
    { $match: match },
    { $unwind: '$topics' },
    { $group: { _id: '$topics', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ])

  const topics = Object.fromEntries(TOPICS.map((tp) => [tp, 0]))
  for (const row of rows) {
    if (row._id) topics[row._id] = row.count
  }
  return { topics, topTopics: rows.slice(0, 10), dateRange: { from: f, to: t } }
}

async function getChannelBreakdown({ range, from, to, ownerId } = {}) {
  const { from: f, to: t } = resolveRange(range, from, to)
  const match = withOwner({ ...dateFilter(f, t) }, ownerId)

  const rows = await Feedback.aggregate([
    { $match: match },
    {
      $group: {
        _id: '$channel',
        total: { $sum: 1 },
        positive: {
          $sum: { $cond: [{ $eq: ['$sentiment', 'Positive'] }, 1, 0] },
        },
        negative: {
          $sum: { $cond: [{ $eq: ['$sentiment', 'Negative'] }, 1, 0] },
        },
        neutral: {
          $sum: { $cond: [{ $eq: ['$sentiment', 'Neutral'] }, 1, 0] },
        },
      },
    },
    { $sort: { total: -1 } },
  ])

  const channels = Object.fromEntries(CHANNELS.map((c) => [c, { total: 0, positive: 0, negative: 0, neutral: 0 }]))
  for (const row of rows) {
    if (row._id) channels[row._id] = {
      total: row.total,
      positive: row.positive,
      negative: row.negative,
      neutral: row.neutral,
    }
  }
  return { channels, breakdown: rows, dateRange: { from: f, to: t } }
}

async function getTrends({ range, from, to, channel, ownerId } = {}) {
  const { from: f, to: t } = resolveRange(range, from, to)
  const match = withOwner({ analysisStatus: 'completed', ...dateFilter(f, t) }, ownerId)
  if (channel) match.channel = channel

  const rows = await Feedback.aggregate([
    { $match: match },
    {
      $group: {
        _id: {
          year: { $year: '$date' },
          month: { $month: '$date' },
          sentiment: '$sentiment',
        },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ])

  const bucketMap = new Map()
  for (const row of rows) {
    const key = `${row._id.year}-${String(row._id.month).padStart(2, '0')}`
    if (!bucketMap.has(key)) {
      bucketMap.set(key, { period: key, Positive: 0, Negative: 0, Neutral: 0, total: 0 })
    }
    const b = bucketMap.get(key)
    if (row._id.sentiment) b[row._id.sentiment] = row.count
    b.total += row.count
  }

  return { trends: Array.from(bucketMap.values()), dateRange: { from: f, to: t } }
}

async function collectStatsForReport({ month, year, channel, ownerId }) {
  const start = new Date(year, month - 1, 1)
  const end = new Date(year, month, 0, 23, 59, 59, 999)
  const match = withOwner({
    date: { $gte: start, $lte: end },
    analysisStatus: 'completed',
  }, ownerId)
  if (channel) match.channel = channel

  const [total, sentimentRows, topicRows, channelRows, examples] = await Promise.all([
    Feedback.countDocuments(match),
    Feedback.aggregate([
      { $match: match },
      { $group: { _id: '$sentiment', count: { $sum: 1 } } },
    ]),
    Feedback.aggregate([
      { $match: match },
      { $unwind: '$topics' },
      { $group: { _id: '$topics', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 15 },
    ]),
    Feedback.aggregate([
      { $match: match },
      { $group: { _id: '$channel', count: { $sum: 1 } } },
    ]),
    Feedback.find(match)
      .sort({ date: -1 })
      .limit(12)
      .select('feedbackText sentiment topics channel date analysisSource')
      .lean(),
  ])

  const sentimentStatistics = Object.fromEntries(SENTIMENTS.map((s) => [s, 0]))
  for (const r of sentimentRows) {
    if (r._id) sentimentStatistics[r._id] = r.count
  }

  const topicStatistics = {}
  for (const r of topicRows) topicStatistics[r._id] = r.count

  return {
    totalFeedback: total,
    sentimentStatistics,
    topicStatistics,
    channelBreakdown: channelRows,
    representativeFeedback: examples.map((e) => ({
      text: e.feedbackText,
      sentiment: e.sentiment,
      topics: e.topics,
      channel: e.channel,
      date: e.date,
      analysisSource: e.analysisSource,
    })),
    rawStats: { month, year, channel: channel || 'all' },
  }
}

module.exports = {
  getOverview,
  getSentimentBreakdown,
  getTopicBreakdown,
  getChannelBreakdown,
  getTrends,
  collectStatsForReport,
  resolveRange,
}