const PDFDocument = require('pdfkit')
const Report = require('../models/Report')
const { collectStatsForReport } = require('./analyticsService')
const { generateMonthlyReport } = require('./geminiService')
const { isGeminiConfigured, getModelName } = require('../config/gemini')
const AppError = require('../utils/AppError')

async function generateReport({ month, year, channel, userId }) {
  if (!isGeminiConfigured()) {
    throw new AppError(
      'Gemini API is not configured. Set GEMINI_API_KEY to generate AI narrative reports.',
      503,
      'GEMINI_NOT_CONFIGURED',
    )
  }

  const stats = await collectStatsForReport({ month, year, channel, ownerId: userId })
  if (stats.totalFeedback === 0) {
    throw new AppError('No analyzed feedback found for the selected period', 404)
  }

  const narrative = await generateMonthlyReport({
    stats: {
      totalFeedback: stats.totalFeedback,
      sentimentStatistics: stats.sentimentStatistics,
      topicStatistics: stats.topicStatistics,
      channelBreakdown: stats.channelBreakdown,
    },
    examples: stats.representativeFeedback,
    month,
    year,
  })

  const report = await Report.create({
    month,
    year,
    channel: channel || null,
    totalFeedback: stats.totalFeedback,
    sentimentStatistics: stats.sentimentStatistics,
    topicStatistics: stats.topicStatistics,
    executiveSummary: narrative.executiveSummary || '',
    complaints: narrative.complaints || [],
    positiveExperiences: narrative.positiveExperiences || [],
    emergingTrends: narrative.emergingTrends || [],
    recommendations: narrative.recommendations || {},
    rawStats: stats.rawStats,
    representativeFeedback: stats.representativeFeedback,
    generatedBy: userId || null,
    modelUsed: getModelName(),
  })

  return report
}

async function listReports({ limit = 20, userId } = {}) {
  const filter = userId ? { generatedBy: userId } : {}
  return Report.find(filter).sort({ generatedAt: -1 }).limit(limit).lean()
}

async function getReportById(id, userId) {
  const filter = { _id: id }
  if (userId) filter.generatedBy = userId
  const report = await Report.findOne(filter).lean()
  if (!report) throw new AppError('Report not found', 404)
  return report
}

function generatePdf(report) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50 })
    const chunks = []
    doc.on('data', (c) => chunks.push(c))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    doc.fontSize(20).text('ChatInsight Monthly Report', { align: 'center' })
    doc.moveDown()
    doc.fontSize(12).text(`Period: ${report.month}/${report.year}`)
    if (report.channel) doc.text(`Channel: ${report.channel}`)
    doc.text(`Total feedback: ${report.totalFeedback}`)
    doc.text(`Generated: ${new Date(report.generatedAt).toISOString()}`)
    if (report.modelUsed) doc.text(`Model: ${report.modelUsed}`)
    doc.moveDown()

    doc.fontSize(14).text('Executive Summary')
    doc.fontSize(11).text(report.executiveSummary || '—')
    doc.moveDown()

    doc.fontSize(14).text('Sentiment Statistics')
    doc.fontSize(11).text(JSON.stringify(report.sentimentStatistics, null, 2))
    doc.moveDown()

    doc.fontSize(14).text('Recommendations')
    const rec = report.recommendations || {}
    doc.fontSize(11)
    doc.text(`Product Quality: ${rec.productQuality || '—'}`)
    doc.text(`Delivery: ${rec.delivery || '—'}`)
    doc.text(`Customer Support: ${rec.customerSupport || '—'}`)
    doc.text(`Overall: ${rec.overall || '—'}`)

    doc.end()
  })
}

module.exports = {
  generateReport,
  listReports,
  getReportById,
  generatePdf,
}