const EvaluationSample = require('../models/EvaluationSample')
const { analyzeFeedback } = require('./geminiService')
const { isGeminiConfigured } = require('../config/gemini')
const { SENTIMENTS, TOPICS } = require('../config/constants')
const AppError = require('../utils/AppError')

function confusionMatrix(actual, predicted) {
  const matrix = {}
  for (const a of SENTIMENTS) {
    matrix[a] = {}
    for (const p of SENTIMENTS) matrix[a][p] = 0
  }
  for (let i = 0; i < actual.length; i++) {
    const a = actual[i]
    const p = predicted[i]
    if (a && p) matrix[a][p] = (matrix[a][p] || 0) + 1
  }
  return matrix
}

function perClassMetrics(actual, predicted, label) {
  let tp = 0
  let fp = 0
  let fn = 0
  for (let i = 0; i < actual.length; i++) {
    const a = actual[i] === label
    const p = predicted[i] === label
    if (a && p) tp += 1
    else if (!a && p) fp += 1
    else if (a && !p) fn += 1
  }
  const precision = tp + fp === 0 ? 0 : tp / (tp + fp)
  const recall = tp + fn === 0 ? 0 : tp / (tp + fn)
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall)
  return { precision, recall, f1, tp, fp, fn }
}

function multiLabelTopicMetrics(actualTopics, predictedTopics) {
  let intersection = 0
  let union = 0
  let exact = 0
  for (let i = 0; i < actualTopics.length; i++) {
    const a = new Set(actualTopics[i] || [])
    const p = new Set(predictedTopics[i] || [])
    const inter = [...a].filter((x) => p.has(x)).length
    const uni = new Set([...a, ...p]).size
    intersection += inter
    union += uni || 1
    if (inter === a.size && inter === p.size && a.size === p.size) exact += 1
  }
  const jaccard = intersection / union
  const exactMatchRate = actualTopics.length ? exact / actualTopics.length : 0
  return { jaccard, exactMatchRate, samples: actualTopics.length }
}

async function runEvaluation({ repredict = false, ownerId } = {}) {
  if (!isGeminiConfigured()) {
    throw new AppError(
      'Gemini API is not configured. Set GEMINI_API_KEY to run evaluation.',
      503,
      'GEMINI_NOT_CONFIGURED',
    )
  }

  const filter = ownerId ? { owner: ownerId } : {}
  const samples = await EvaluationSample.find(filter).sort({ createdAt: 1 })
  if (samples.length === 0) {
    throw new AppError('No evaluation samples found', 400)
  }

  const actualSentiments = []
  const predictedSentiments = []
  const actualTopics = []
  const predictedTopics = []

  for (const sample of samples) {
    if (!sample.predictedSentiment || repredict) {
      const result = await analyzeFeedback(sample.text)
      sample.predictedSentiment = result.sentiment
      sample.predictedTopics = result.topics
      await sample.save()
    }
    actualSentiments.push(sample.actualSentiment)
    predictedSentiments.push(sample.predictedSentiment)
    actualTopics.push(sample.actualTopics)
    predictedTopics.push(sample.predictedTopics)
  }

  let correct = 0
  for (let i = 0; i < actualSentiments.length; i++) {
    if (actualSentiments[i] === predictedSentiments[i]) correct += 1
  }
  const sentimentAccuracy = (correct / actualSentiments.length) * 100

  const matrix = confusionMatrix(actualSentiments, predictedSentiments)
  const perSentiment = {}
  for (const s of SENTIMENTS) {
    perSentiment[s] = perClassMetrics(actualSentiments, predictedSentiments, s)
  }

  const topicMetrics = multiLabelTopicMetrics(actualTopics, predictedTopics)

  let topicHits = 0
  let topicTotal = 0
  for (let i = 0; i < actualTopics.length; i++) {
    const a = new Set(actualTopics[i] || [])
    for (const t of predictedTopics[i] || []) {
      topicTotal += 1
      if (a.has(t)) topicHits += 1
    }
  }
  const topicPrecision = topicTotal ? (topicHits / topicTotal) * 100 : 0

  return {
    sampleCount: samples.length,
    sentimentAccuracy,
    confusionMatrix: matrix,
    perSentiment,
    topicMetrics: {
      ...topicMetrics,
      precisionPct: topicPrecision,
      allowedTopics: TOPICS,
    },
    note: 'Metrics computed from stored evaluation samples using live Gemini predictions.',
  }
}

module.exports = { runEvaluation }