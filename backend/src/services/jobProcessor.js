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

async function executeBatchJob(job, pending) {
  if (runningJobs.has(job.jobId)) return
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
    logger.info(`Batch job ${job.jobId}: processed=${processed} failed=${failed}`)
  } catch (err) {
    logger.error(`Batch job ${job.jobId} crashed:`, err)
    job.status = 'failed'
    job.errors = [err.message || 'Batch analysis failed']
    await job.save().catch(() => {})
  } finally {
    runningJobs.delete(job.jobId)
  }
}

async function processBatchAnalysis({
  limit,
  jobId: existingJobId,
  importJobId,
  ownerId,
  wait = false,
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
    // Only scope to this import when it actually inserted rows.
    // Empty ids + wait=false still analyzes owner pending (re-upload / duplicates case).
    if (ids.length > 0) query.feedbackId = { $in: ids }
  }

  const max = limit || BATCH_SIZE * 10
  const pending = await Feedback.find(query).sort({ date: -1 }).limit(max)
  if (pending.length === 0) {
    return {
      jobId: null,
      processed: 0,
      failed: 0,
      total: 0,
      status: 'completed',
      message: 'No pending feedback to analyze',
    }
  }

  let job
  if (existingJobId) {
    job = await AnalysisJob.findOne({ jobId: existingJobId, ...ownerFilter(owner) })
    if (!job) throw new AppError('Analysis job not found', 404)
    job.status = 'running'
    job.totalRecords = pending.length
    job.pendingRecords = pending.length
    job.processedRecords = 0
    job.failedRecords = 0
    await job.save()
  } else {
    job = await AnalysisJob.create({
      owner,
      jobId: uuidv4(),
      type: 'analyze-batch',
      status: 'running',
      totalRecords: pending.length,
      pendingRecords: pending.length,
      processedRecords: 0,
      failedRecords: 0,
      meta: { importJobId: importJobId || null },
    })
  }

  if (runningJobs.has(job.jobId)) {
    return {
      jobId: job.jobId,
      processed: job.processedRecords || 0,
      failed: job.failedRecords || 0,
      total: job.totalRecords,
      status: 'running',
      message: 'Job already running',
    }
  }

  if (wait) {
    await executeBatchJob(job, pending)
    return {
      jobId: job.jobId,
      processed: job.processedRecords,
      failed: job.failedRecords,
      total: pending.length,
      status: job.status,
    }
  }

  // Return immediately — Gemini batches can take many minutes.
  setImmediate(() => {
    executeBatchJob(job, pending).catch((err) => {
      logger.error(`Unhandled batch error ${job.jobId}:`, err)
    })
  })

  return {
    jobId: job.jobId,
    processed: 0,
    failed: 0,
    total: pending.length,
    status: 'running',
    message: `Analysis started for ${pending.length} feedback items`,
  }
}

async function startAnalysisForImport(importJobId, ownerId) {
  const importJob = await AnalysisJob.findOne({
    jobId: importJobId,
    type: 'import',
    ...ownerFilter(ownerId),
  })
  if (!importJob) throw new AppError('Import job not found', 404)

  const ids = importJob.meta?.feedbackIds || []
  const pendingCount = await Feedback.countDocuments({
    ...ownerFilter(ownerId),
    analysisStatus: 'pending',
    isDemo: { $ne: true },
    ...(ids.length > 0 ? { feedbackId: { $in: ids } } : {}),
  })

  // Cap per run so free-tier hosts stay responsive; user can click Start again.
  const limit = Math.min(pendingCount, 500)

  if (pendingCount === 0) {
    return {
      jobId: null,
      processed: 0,
      failed: 0,
      total: 0,
      status: 'completed',
      message:
        ids.length === 0
          ? 'Nothing new was imported (duplicates). Existing rows are already analyzed or missing.'
          : 'No pending feedback left for this import.',
    }
  }

  return processBatchAnalysis({
    limit,
    importJobId,
    ownerId,
    wait: false,
  })
}

module.exports = { processBatchAnalysis, startAnalysisForImport }
