const Feedback = require('../models/Feedback')
const { analyzeFeedback } = require('./geminiService')
const { isGeminiConfigured } = require('../config/gemini')
const AppError = require('../utils/AppError')

async function applyAnalysis(feedbackDoc, analysis, source) {
  feedbackDoc.sentiment = analysis.sentiment
  feedbackDoc.confidence = analysis.confidence
  feedbackDoc.topics = analysis.topics
  feedbackDoc.positiveAspects = analysis.positiveAspects
  feedbackDoc.negativeAspects = analysis.negativeAspects
  feedbackDoc.explanation = analysis.explanation
  feedbackDoc.analysisStatus = 'completed'
  feedbackDoc.analysisSource = source
  feedbackDoc.errorMessage = null
  await feedbackDoc.save()
  return feedbackDoc
}

async function analyzeAndSave(feedbackDoc, { force = false } = {}) {
  if (
    feedbackDoc.analysisStatus === 'completed' &&
    !force &&
    feedbackDoc.analysisSource === 'gemini'
  ) {
    return feedbackDoc
  }

  if (!isGeminiConfigured()) {
    throw new AppError(
      'Gemini API is not configured. Set GEMINI_API_KEY to analyze feedback.',
      503,
      'GEMINI_NOT_CONFIGURED',
    )
  }

  feedbackDoc.analysisStatus = 'processing'
  feedbackDoc.errorMessage = null
  await feedbackDoc.save()

  try {
    const analysis = await analyzeFeedback(feedbackDoc.feedbackText)
    return applyAnalysis(feedbackDoc, analysis, 'gemini')
  } catch (err) {
    feedbackDoc.analysisStatus = 'failed'
    feedbackDoc.errorMessage = err.message
    await feedbackDoc.save()
    throw err
  }
}

async function reanalyze(id, { force = true } = {}) {
  const feedback = await Feedback.findById(id)
  if (!feedback) {
    throw new AppError('Feedback not found', 404)
  }
  return analyzeAndSave(feedback, { force })
}

module.exports = { analyzeAndSave, reanalyze, applyAnalysis }