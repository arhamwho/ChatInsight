const DEFAULT_MODEL = 'gemini-3.5-flash-lite'

function getModelName() {
  return process.env.GEMINI_MODEL || DEFAULT_MODEL
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY
  if (!apiKey) {
    return null
  }
  const { GoogleGenerativeAI } = require('@google/generative-ai')
  return new GoogleGenerativeAI(apiKey)
}

function isGeminiConfigured() {
  return Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY.trim())
}

function assertGeminiConfigured() {
  if (!isGeminiConfigured()) {
    const err = new Error(
      'Gemini API is not configured. Set GEMINI_API_KEY in your environment.',
    )
    err.statusCode = 503
    err.code = 'GEMINI_NOT_CONFIGURED'
    throw err
  }
}

module.exports = {
  getGeminiClient,
  isGeminiConfigured,
  getModelName,
  assertGeminiConfigured,
}