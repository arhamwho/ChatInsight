const mongoose = require('mongoose')
const { SENTIMENTS } = require('../config/constants')

const evaluationSampleSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true,
  },
  text: { type: String, required: true },
  actualSentiment: { type: String, enum: SENTIMENTS, required: true },
  actualTopics: { type: [String], default: [] },
  predictedSentiment: { type: String, enum: [...SENTIMENTS, null], default: null },
  predictedTopics: { type: [String], default: [] },
  createdAt: { type: Date, default: Date.now },
})

module.exports = mongoose.model('EvaluationSample', evaluationSampleSchema)