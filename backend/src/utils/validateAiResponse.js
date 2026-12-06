const { SENTIMENTS, TOPICS } = require('../config/constants')

function asStringArray(value) {
  if (!Array.isArray(value)) return []
  return value.filter((item) => typeof item === 'string' && item.trim()).map((s) => s.trim())
}

function validateAiResponse(raw) {
  if (!raw || typeof raw !== 'object') {
    throw new Error('AI response must be a JSON object')
  }

  const sentiment = raw.sentiment
  if (!SENTIMENTS.includes(sentiment)) {
    throw new Error(`Invalid sentiment: ${sentiment}`)
  }

  let confidence = Number(raw.confidence)
  if (Number.isNaN(confidence)) confidence = 0.5
  confidence = Math.min(1, Math.max(0, confidence))

  const allowed = new Set(TOPICS)
  const topics = asStringArray(raw.topics).filter((t) => allowed.has(t))
  if (topics.length === 0) {
    topics.push('Other')
  }

  const positiveAspects = asStringArray(raw.positiveAspects)
  const negativeAspects = asStringArray(raw.negativeAspects)

  const explanation =
    typeof raw.explanation === 'string' ? raw.explanation.trim() : ''

  return {
    sentiment,
    confidence,
    topics,
    positiveAspects,
    negativeAspects,
    explanation,
  }
}

module.exports = { validateAiResponse }