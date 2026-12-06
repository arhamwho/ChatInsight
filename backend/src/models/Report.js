const mongoose = require('mongoose')
const { CHANNELS } = require('../config/constants')

const reportSchema = new mongoose.Schema({
  month: { type: Number, required: true, min: 1, max: 12 },
  year: { type: Number, required: true },
  channel: { type: String, enum: [...CHANNELS, null], default: null },
  totalFeedback: { type: Number, default: 0 },
  sentimentStatistics: { type: mongoose.Schema.Types.Mixed, default: {} },
  topicStatistics: { type: mongoose.Schema.Types.Mixed, default: {} },
  executiveSummary: { type: String, default: '' },
  complaints: { type: [String], default: [] },
  positiveExperiences: { type: [String], default: [] },
  emergingTrends: { type: [String], default: [] },
  recommendations: {
    productQuality: { type: String, default: '' },
    delivery: { type: String, default: '' },
    customerSupport: { type: String, default: '' },
    overall: { type: String, default: '' },
  },
  rawStats: { type: mongoose.Schema.Types.Mixed, default: {} },
  representativeFeedback: { type: [mongoose.Schema.Types.Mixed], default: [] },
  generatedAt: { type: Date, default: Date.now },
  generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  modelUsed: { type: String, default: null },
})

reportSchema.index({ generatedBy: 1, year: -1, month: -1 })
reportSchema.index({ year: 1, month: 1, channel: 1 })

module.exports = mongoose.model('Report', reportSchema)