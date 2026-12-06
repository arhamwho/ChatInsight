const {
  getOverview,
  getSentimentBreakdown,
  getTopicBreakdown,
  getChannelBreakdown,
  getTrends,
} = require('../services/analyticsService')

async function overview(req, res) {
  const data = await getOverview(req.query)
  res.json(data)
}

async function sentiment(req, res) {
  res.json(await getSentimentBreakdown(req.query))
}

async function topics(req, res) {
  res.json(await getTopicBreakdown(req.query))
}

async function channels(req, res) {
  res.json(await getChannelBreakdown(req.query))
}

async function trends(req, res) {
  res.json(await getTrends(req.query))
}

module.exports = { overview, sentiment, topics, channels, trends }