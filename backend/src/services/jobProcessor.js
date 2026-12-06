const { v4: uuidv4 } = require('uuid')
const Feedback = require('../models/Feedback')
const AnalysisJob = require('../models/AnalysisJob')
const { BATCH_SIZE, GEMINI_CONCURRENCY } = require('../config/constants')
const { analyzeAndSave } = require('./sentimentService')
const { isGeminiConfigured } = require('../config/gemini')
const AppError = require('../utils/AppError')
const { ownerFilter, toObjectId } = require('../utils/tenant')
const logger = require('../utils/logger')

const runningJobs = new Map()

async function runWithConcurrency(items, limit, fn) {
  const results = []
  let idx = 0

  async function worker() {
    while (idx < items.length) {
      const current = idx
      idx += 1
      try {
        results[current] = { ok: true, value: await fn(items[current]) }
      } catch (err) {
        results[current] = { ok: false, error: err }
      }
    }
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () => worker())
  await Promise.all(workers)
  return results
}

async function processBatchAnalysis({
  limit,
  jobId: existingJobId,
  importJobId,
  ownerId,
} = {}) {
  if (!isGeminiConfigured()) {
    throw new AppError(
      'Gemini API is not configured. Set GEMINI_API_KEY to run batch analysis.',
      503,
      'GEMINI_NOT_CONFIGURED',
    )
  }

  const owner = toObjectId(ownerId)
  if (!owner) throw new AppError('Not authorized', 401)

  const query = {
    ...ownerFilter(owner),
    analysisStatus: 'pending',
    isDemo: { $ne: true },
  }
  if (importJobId) {
    const importJob = await AnalysisJob.findOne({
      jobId: importJobId,
      type: 'import',
      ...ownerFilter(owner),
    })
    if (!importJob) throw new AppError('Import job not found', 404)
    const ids = importJob.meta?.feedbackIds || []
    if (ids.length > 0) query.feedbackId = { $in: ids }
  }

  const max = limit || BATCH_SIZE * 10
  const pending = await Feedback.find(query).sort({ date: -1 }).limit(max)
  if (pending.length === 0) {
    return { processed: 0, failed: 0, message: 'No pending feedback to analyze' }
  }

  let job
  if (existingJobId) {
    job = await AnalysisJob.findOne({ jobId: existingJobId, ...ownerFilter(owner) })
    if (!job) throw new AppError('Analysis job not found', 404)
    job.status = 'running'
    job.totalRecords = pending.length
    job.pendingRecords = pending.length
    await job.save()
  } else {
    job = await AnalysisJob.create({
      owner,
      jobId: uuidv4(),
      type: 'analyze-batch',
      status: 'running',
      totalRecords: pending.length,
      pendingRecords: pending.length,
      meta: { importJobId: importJobId || null },
    })
  }

  if (runningJobs.has(job.jobId)) {
    return { jobId: job.jobId, message: 'Job already running' }
  }
  runningJobs.set(job.jobId, true)

  let processed = 0
  let failed = 0
  const errors = []

  try {
    for (let i = 0; i < pending.length; i += BATCH_SIZE) {
      const batch = pending.slice(i, i + BATCH_SIZE)
      const results = await runWithConcurrency(batch, GEMINI_CONCURRENCY, (doc) =>
        analyzeAndSave(doc, { force: true }),
      )

      for (const r of results) {
        if (r.ok) processed += 1
        else {
          failed += 1
          errors.push(r.error?.message || 'Unknown error')
        }
      }

      job.processedRecords = processed
      job.failedRecords = failed
      job.pendingRecords = Math.max(0, pending.length - processed - failed)
      await job.save()
    }

    job.status = failed === pending.length ? 'failed' : 'completed'
    job.errors = errors.slice(0, 100)
    await job.save()
  } finally {
    runningJobs.delete(job.jobId)
  }

  logger.info(`Batch job ${job.jobId}: processed=${processed} failed=${failed}`)
  return { jobId: job.jobId, processed, failed, total: pending.length }
}

async function startAnalysisForImport(importJobId, ownerId) {
  const importJob = await AnalysisJob.findOne({
    jobId: importJobId,
    type: 'import',
    ...ownerFilter(ownerId),
  })
  if (!importJob) throw new AppError('Import job not found', 404)

  const pendingCount = await Feedback.countDocuments({
    ...ownerFilter(ownerId),
    analysisStatus: 'pending',
    isDemo: false,
  })

  return processBatchAnalysis({
    limit: importJob.processedRecords || pendingCount,
    importJobId,
    ownerId,
  })
}

module.exports = { processBatchAnalysis, startAnalysisForImport }
