const EvaluationSample = require('../models/EvaluationSample')
const { EVALUATION_BENCHMARKS } = require('../config/constants')
const { runEvaluation } = require('../services/evaluationService')
const AppError = require('../utils/AppError')
const { SENTIMENTS } = require('../config/constants')

async function benchmarks(req, res) {
  res.json(EVALUATION_BENCHMARKS)
}

async function addSample(req, res) {
  const { text, actualSentiment, actualTopics } = req.body
  if (!text || !actualSentiment) {
    throw new AppError('text and actualSentiment are required', 400)
  }
  if (!SENTIMENTS.includes(actualSentiment)) {
    throw new AppError(`actualSentiment must be one of: ${SENTIMENTS.join(', ')}`, 400)
  }
  const sample = await EvaluationSample.create({
    text,
    actualSentiment,
    actualTopics: actualTopics || [],
  })
  res.status(201).json(sample)
}

async function listSamples(req, res) {
  const samples = await EvaluationSample.find().sort({ createdAt: -1 }).lean()
  res.json({ data: samples })
}

async function runEval(req, res) {
  const repredict = req.body.repredict === true
  const result = await runEvaluation({ repredict })
  res.json(result)
}

module.exports = { benchmarks, addSample, listSamples, runEval }