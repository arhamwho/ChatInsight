const crypto = require('crypto')
const fs = require('fs')
const Papa = require('papaparse')
const { v4: uuidv4 } = require('uuid')
const Feedback = require('../models/Feedback')
const AnalysisJob = require('../models/AnalysisJob')
const { preprocessFeedbackRow } = require('../utils/textPreprocess')
const { ownerFilter, toObjectId } = require('../utils/tenant')
const logger = require('../utils/logger')

const CHUNK_SIZE = 500

function hashRow(text, date) {
  return crypto
    .createHash('sha256')
    .update(`${text}|${date?.toISOString()}`)
    .digest('hex')
    .slice(0, 16)
}

async function parseCsvFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8')
  const parsed = Papa.parse(content, {
    header: true,
    skipEmptyLines: true,
    fastMode: false,
  })
  if (parsed.errors?.length) {
    logger.warn('CSV parse warnings:', parsed.errors.slice(0, 3))
  }
  return parsed.data
}

async function existingIdSet(owner, candidateIds) {
  const existing = new Set()
  const unique = [...new Set(candidateIds)]
  for (let i = 0; i < unique.length; i += 1000) {
    const slice = unique.slice(i, i + 1000)
    const rows = await Feedback.find({
      ...ownerFilter(owner),
      feedbackId: { $in: slice },
    })
      .select('feedbackId')
      .lean()
    for (const row of rows) existing.add(row.feedbackId)
  }
  return existing
}

async function importCsvFromFile(filePath, { originalName, ownerId } = {}) {
  const started = Date.now()
  const owner = toObjectId(ownerId)
  if (!owner) throw new Error('ownerId is required for import')

  const jobId = uuidv4()
  const job = await AnalysisJob.create({
    owner,
    jobId,
    type: 'import',
    status: 'running',
    meta: { fileName: originalName || filePath },
  })

  const rows = await parseCsvFile(filePath)
  logger.info(`Import ${jobId}: parsed ${rows.length} rows in ${Date.now() - started}ms`)

  const seen = new Set()
  const candidates = []
  const skippedSamples = []
  let skippedCount = 0
  let duplicates = 0

  for (const row of rows) {
    const pre = preprocessFeedbackRow(row)
    if (!pre.valid) {
      skippedCount += 1
      if (skippedSamples.length < 50) {
        skippedSamples.push({ reason: pre.errors.join('; ') })
      }
      continue
    }

    const id = pre.feedbackId || `IMP-${hashRow(pre.feedbackText, pre.date)}`
    const dedupeKey = `${id}|${pre.feedbackText}|${pre.date.toISOString()}`
    if (seen.has(dedupeKey) || seen.has(id)) {
      duplicates += 1
      continue
    }
    seen.add(dedupeKey)
    seen.add(id)

    candidates.push({
      owner,
      feedbackId: id,
      feedbackText: pre.feedbackText,
      date: pre.date,
      channel: pre.channel,
      analysisStatus: 'pending',
      analysisSource: null,
      isDemo: false,
    })
  }

  const already = await existingIdSet(
    owner,
    candidates.map((c) => c.feedbackId),
  )

  const toInsert = []
  for (const doc of candidates) {
    if (already.has(doc.feedbackId)) {
      duplicates += 1
      continue
    }
    toInsert.push(doc)
  }

  logger.info(
    `Import ${jobId}: inserting ${toInsert.length} (dupes=${duplicates}, skipped=${skippedCount})`,
  )

  let inserted = 0
  const insertedFeedbackIds = []
  for (let i = 0; i < toInsert.length; i += CHUNK_SIZE) {
    const chunk = toInsert.slice(i, i + CHUNK_SIZE)
    try {
      const docs = await Feedback.insertMany(chunk, { ordered: false })
      inserted += docs.length
      for (const d of docs) insertedFeedbackIds.push(d.feedbackId)
    } catch (err) {
      // Partial success on duplicate key races
      const docs = err.insertedDocs || []
      inserted += docs.length
      for (const d of docs) if (d.feedbackId) insertedFeedbackIds.push(d.feedbackId)
      if (!err.insertedDocs && err.writeErrors) {
        inserted += chunk.length - err.writeErrors.length
        duplicates += err.writeErrors.length
      } else if (!err.insertedDocs) {
        throw err
      }
    }
  }

  job.totalRecords = rows.length
  job.processedRecords = inserted
  job.failedRecords = skippedCount
  job.pendingRecords = inserted
  job.status = 'completed'
  job.meta = {
    ...job.meta,
    skipped: skippedCount,
    duplicates,
    invalidSamples: skippedSamples.slice(0, 20),
    feedbackIds: insertedFeedbackIds,
    durationMs: Date.now() - started,
  }
  job.errors = skippedSamples.map((s) => s.reason)
  await job.save()

  logger.info(`Import ${jobId}: done inserted=${inserted} in ${Date.now() - started}ms`)

  return {
    jobId,
    totalRows: rows.length,
    inserted,
    skipped: skippedCount,
    duplicates,
    pendingAnalysis: inserted,
  }
}

async function getJobStatus(jobId, ownerId) {
  const job = await AnalysisJob.findOne({ jobId, ...ownerFilter(ownerId) })
  if (!job) return null
  return job
}

async function listRecentJobs(ownerId, { limit = 10 } = {}) {
  const owner = toObjectId(ownerId)
  const jobs = await AnalysisJob.find({ ...ownerFilter(owner) })
    .sort({ updatedAt: -1 })
    .limit(limit)
    .lean()

  const pendingAnalysis = await Feedback.countDocuments({
    ...ownerFilter(owner),
    analysisStatus: 'pending',
    isDemo: { $ne: true },
  })

  const analyzed = await Feedback.countDocuments({
    ...ownerFilter(owner),
    analysisStatus: 'completed',
    isDemo: { $ne: true },
  })

  return { jobs, pendingAnalysis, analyzed }
}

module.exports = { importCsvFromFile, getJobStatus, listRecentJobs, parseCsvFile }
