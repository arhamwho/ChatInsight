const mongoose = require('mongoose')

const analysisJobSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    jobId: { type: String, required: true, unique: true, index: true },
    type: { type: String, enum: ['import', 'analyze-batch'], required: true },
    totalRecords: { type: Number, default: 0 },
    processedRecords: { type: Number, default: 0 },
    failedRecords: { type: Number, default: 0 },
    pendingRecords: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['pending', 'running', 'completed', 'failed'],
      default: 'pending',
      index: true,
    },
    errors: { type: [String], default: [] },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true, suppressReservedKeysWarning: true },
)

module.exports = mongoose.model('AnalysisJob', analysisJobSchema)