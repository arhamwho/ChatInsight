const {
  getOverview,
  getSentimentBreakdown,
  getTopicBreakdown,
  getChannelBreakdown,
  getTrends,
} = require('../services/analyticsService')

function withOwnerQuery(req) {
  return { ...req.query, ownerId: req.user._id }
}

async function overview(req, res) {
  res.json(await getOverview(withOwnerQuery(req)))
}

async function sentiment(req, res) {
  res.json(await getSentimentBreakdown(withOwnerQuery(req)))
}

async function topics(req, res) {
  res.json(await getTopicBreakdown(withOwnerQuery(req)))
}

async function channels(req, res) {
  res.json(await getChannelBreakdown(withOwnerQuery(req)))
}

async function trends(req, res) {
  res.json(await getTrends(withOwnerQuery(req)))
}

module.exports = { overview, sentiment, topics, channels, trends }
