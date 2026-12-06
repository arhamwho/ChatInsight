const fs = require('fs')
const { importCsvFromFile, getJobStatus } = require('../services/importService')
const { startAnalysisForImport } = require('../services/jobProcessor')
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

async function startImportAnalysis(req, res) {
  const result = await startAnalysisForImport(req.params.jobId, req.user._id)
  res.json(result)
}

module.exports = { uploadCsv, jobStatus, startImportAnalysis }
