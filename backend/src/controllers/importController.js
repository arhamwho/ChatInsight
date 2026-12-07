const fs = require('fs')
const {
  importCsvFromFile,
  getJobStatus,
  listRecentJobs,
} = require('../services/importService')
const { startAnalysisForImport, processBatchAnalysis } = require('../services/jobProcessor')
const AppError = require('../utils/AppError')

async function uploadCsv(req, res) {
  if (!req.file) throw new AppError('CSV file is required (field: file)', 400)
  try {
    const summary = await importCsvFromFile(req.file.path, {
      originalName: req.file.originalname,
      ownerId: req.user._id,
    })
    res.status(201).json(summary)
  } finally {
    fs.unlink(req.file.path, () => {})
  }
}

async function jobStatus(req, res) {
  const job = await getJobStatus(req.params.jobId, req.user._id)
  if (!job) throw new AppError('Job not found', 404)
  res.json(job)
}

async function recentJobs(req, res) {
  const data = await listRecentJobs(req.user._id, { limit: 15 })
  res.json(data)
}

async function startImportAnalysis(req, res) {
  const result = await startAnalysisForImport(req.params.jobId, req.user._id)
  res.json(result)
}

async function startPendingAnalysis(req, res) {
  const limit = Math.min(parseInt(req.body?.limit, 10) || 500, 500)
  const result = await processBatchAnalysis({
    limit,
    ownerId: req.user._id,
    wait: false,
  })
  res.json(result)
}

module.exports = {
  uploadCsv,
  jobStatus,
  recentJobs,
  startImportAnalysis,
  startPendingAnalysis,
}
