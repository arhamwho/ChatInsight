const mongoose = require('mongoose')
const { getConnectionState } = require('../config/db')
const { isGeminiConfigured } = require('../config/gemini')
const Feedback = require('../models/Feedback')

async function health(req, res) {
  const mongo = getConnectionState()
  let demoMode = false
  try {
    const demoCount = await Feedback.countDocuments({ isDemo: true })
    const total = await Feedback.countDocuments()
    demoMode = total > 0 && demoCount > 0
  } catch {
    demoMode = false
  }

  res.json({
    status: 'ok',
    service: 'ChatInsight API',
    timestamp: new Date().toISOString(),
    mongo: {
      ...mongo,
      connected: mongoose.connection.readyState === 1,
    },
    geminiConfigured: isGeminiConfigured(),
    demoMode,
  })
}

module.exports = { health }