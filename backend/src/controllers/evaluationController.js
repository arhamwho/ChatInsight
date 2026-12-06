const EvaluationSample = require('../models/EvaluationSample')
const { EVALUATION_BENCHMARKS, SENTIMENTS } = require('../config/constants')
const { runEvaluation } = require('../services/evaluationService')
const AppError = require('../utils/AppError')
const { ownerFilter } = require('../utils/tenant')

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
    owner: req.user._id,
    text,
    actualSentiment,
    actualTopics: actualTopics || [],
  })
  res.status(201).json(sample)
}

async function listSamples(req, res) {
  const samples = await EvaluationSample.find(ownerFilter(req.user._id))
    .sort({ createdAt: -1 })
    .lean()
  res.json({ data: samples })
}

async function runEval(req, res) {
  const repredict = req.body.repredict === true
  const result = await runEvaluation({ repredict, ownerId: req.user._id })
  res.json(result)
}

module.exports = { benchmarks, addSample, listSamples, runEval }
