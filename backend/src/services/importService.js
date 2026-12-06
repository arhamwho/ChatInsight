const crypto = require('crypto')
const fs = require('fs')
const Papa = require('papaparse')
const { v4: uuidv4 } = require('uuid')
const Feedback = require('../models/Feedback')
const AnalysisJob = require('../models/AnalysisJob')
const { preprocessFeedbackRow } = require('../utils/textPreprocess')
const { ownerFilter, toObjectId } = require('../utils/tenant')
const logger = require('../utils/logger')

const CHUNK_SIZE = 200

function hashRow(text, date) {
  return crypto
    .createHash('sha256')
    .update(`${text}|${date?.toISOString()}`)
    .digest('hex')
    .slice(0, 16)
}

async function parseCsvFile(filePath) {
  const content = fs.readFileSync(filePath, 'utf8')
  const parsed = Papa.parse(content, { header: true, skipEmptyLines: true })
  if (parsed.errors?.length) {
    logger.warn('CSV parse warnings:', parsed.errors.slice(0, 3))
  }
  return parsed.data
}

async function importCsvFromFile(filePath, { originalName, ownerId } = {}) {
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
  const seen = new Set()
  const toInsert = []
  const skipped = []
  let duplicates = 0

  for (const row of rows) {
    const pre = preprocessFeedbackRow(row)
    if (!pre.valid) {
      skipped.push({ reason: pre.errors.join('; '), row })
      continue
    }

    const id = pre.feedbackId || `IMP-${hashRow(pre.feedbackText, pre.date)}`

    const dedupeKey = `${id}|${pre.feedbackText}|${pre.date.toISOString()}`
    if (seen.has(dedupeKey)) {
      duplicates += 1
      continue
    }
    seen.add(dedupeKey)

    const existing = await Feedback.findOne({
      feedbackId: id,
      ...ownerFilter(owner),
    }).select('_id')
    if (existing) {
      duplicates += 1
      continue
    }

    toInsert.push({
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

  let inserted = 0
  const insertedFeedbackIds = []
  for (let i = 0; i < toInsert.length; i += CHUNK_SIZE) {
    const chunk = toInsert.slice(i, i + CHUNK_SIZE)
    const result = await Feedback.insertMany(chunk, { ordered: false }).catch((err) => {
      if (err.insertedDocs) return err.insertedDocs
      throw err
    })
    const docs = Array.isArray(result) ? result : chunk
    inserted += docs.length
    for (const d of docs) {
      if (d.feedbackId) insertedFeedbackIds.push(d.feedbackId)
    }
  }

  job.totalRecords = rows.length
  job.processedRecords = inserted
  job.failedRecords = skipped.length
  job.pendingRecords = inserted
  job.status = 'completed'
  job.meta = {
    ...job.meta,
    skipped: skipped.length,
    duplicates,
    invalidSamples: skipped.slice(0, 20),
    feedbackIds: insertedFeedbackIds,
  }
  job.errors = skipped.slice(0, 50).map((s) => s.reason)
  await job.save()

  return {
    jobId,
    totalRows: rows.length,
    inserted,
    skipped: skipped.length,
    duplicates,
    pendingAnalysis: inserted,
  }
}

async function getJobStatus(jobId, ownerId) {
  const job = await AnalysisJob.findOne({ jobId, ...ownerFilter(ownerId) })
  if (!job) return null
  return job
}

module.exports = { importCsvFromFile, getJobStatus, parseCsvFile }
