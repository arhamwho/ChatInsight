const mongoose = require('mongoose')
const {
  CHANNELS,
  SENTIMENTS,
  ANALYSIS_STATUSES,
} = require('../config/constants')

const feedbackSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    feedbackId: { type: String, required: true, index: true },
    feedbackText: { type: String, required: true },
    date: { type: Date, required: true, index: true },
    channel: { type: String, enum: CHANNELS, required: true, index: true },
    sentiment: { type: String, enum: SENTIMENTS, default: null, index: true },
    confidence: { type: Number, min: 0, max: 1, default: null },
    topics: { type: [String], default: [], index: true },
    positiveAspects: { type: [String], default: [] },
    negativeAspects: { type: [String], default: [] },
    explanation: { type: String, default: '' },
    analysisStatus: {
      type: String,
      enum: ANALYSIS_STATUSES,
      default: 'pending',
      index: true,
    },
    analysisSource: {
      type: String,
      enum: ['demo', 'gemini', null],
      default: null,
    },
    isDemo: { type: Boolean, default: false },
    errorMessage: { type: String, default: null },
  },
  { timestamps: true },
)

feedbackSchema.index({ owner: 1, feedbackId: 1 }, { unique: true })
feedbackSchema.index({ feedbackText: 'text' })

module.exports = mongoose.model('Feedback', feedbackSchema)
