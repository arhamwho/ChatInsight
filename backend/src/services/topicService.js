const Feedback = require('../models/Feedback')
const { TOPICS } = require('../config/constants')

function buildDateMatch(from, to) {
  const match = {}
  if (from || to) {
    match.date = {}
    if (from) match.date.$gte = new Date(from)
    if (to) match.date.$lte = new Date(to)
  }
  return match
}

async function getTopicStatistics({ from, to, channel, sentiment } = {}) {
  const match = { analysisStatus: 'completed', ...buildDateMatch(from, to) }
  if (channel) match.channel = channel
  if (sentiment) match.sentiment = sentiment

  const pipeline = [
    { $match: match },
    { $unwind: '$topics' },
    { $group: { _id: '$topics', count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]

  const rows = await Feedback.aggregate(pipeline)
  const map = Object.fromEntries(TOPICS.map((t) => [t, 0]))
  for (const row of rows) {
    if (row._id) map[row._id] = row.count
  }
  return { topics: map, breakdown: rows.map((r) => ({ topic: r._id, count: r.count })) }
}

module.exports = { getTopicStatistics, buildDateMatch }