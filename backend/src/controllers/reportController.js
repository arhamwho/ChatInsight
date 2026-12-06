const {
  generateReport,
  listReports,
  getReportById,
  generatePdf,
} = require('../services/reportService')

async function generate(req, res) {
  const { month, year, channel } = req.body
  if (!month || !year) {
    const AppError = require('../utils/AppError')
    throw new AppError('month and year are required', 400)
  }
  const report = await generateReport({
    month: Number(month),
    year: Number(year),
    channel,
    userId: req.user?._id,
  })
  res.status(201).json(report)
}

async function list(req, res) {
  const reports = await listReports({ limit: req.query.limit })
  res.json({ data: reports })
}

async function getOne(req, res) {
  const report = await getReportById(req.params.id)
  res.json(report)
}

async function downloadPdf(req, res) {
  const report = await getReportById(req.params.id)
  const buffer = await generatePdf(report)
  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="chatinsight-report-${report.year}-${report.month}.pdf"`,
  )
  res.send(buffer)
}

module.exports = { generate, list, getOne, downloadPdf }