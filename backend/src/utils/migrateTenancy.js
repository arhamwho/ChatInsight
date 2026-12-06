const Feedback = require('../models/Feedback')
const AnalysisJob = require('../models/AnalysisJob')
const EvaluationSample = require('../models/EvaluationSample')
const User = require('../models/User')
const logger = require('./logger')

/**
 * Assign legacy (owner-less) rows to the admin account, then sync indexes
 * so per-user unique feedbackId constraints apply cleanly.
 */
async function migrateTenancy() {
  let admin = await User.findOne({ email: 'admin@chatinsight.local' })
  if (!admin) {
    admin = await User.findOne({ role: 'admin' }).sort({ createdAt: 1 })
  }
  if (!admin) {
    logger.warn('Tenancy migration skipped — no admin user found')
    return
  }

  const ownerId = admin._id

  const [fb, jobs, samples] = await Promise.all([
    Feedback.updateMany({ owner: { $exists: false } }, { $set: { owner: ownerId } }),
    AnalysisJob.updateMany({ owner: { $exists: false } }, { $set: { owner: ownerId } }),
    EvaluationSample.updateMany({ owner: { $exists: false } }, { $set: { owner: ownerId } }),
  ])

  // Also catch null owners
  await Promise.all([
    Feedback.updateMany({ owner: null }, { $set: { owner: ownerId } }),
    AnalysisJob.updateMany({ owner: null }, { $set: { owner: ownerId } }),
    EvaluationSample.updateMany({ owner: null }, { $set: { owner: ownerId } }),
  ])

  try {
    // Drop legacy global unique index on feedbackId if present
    const indexes = await Feedback.collection.indexes()
    const legacy = indexes.find(
      (idx) => idx.unique && idx.key && idx.key.feedbackId === 1 && !idx.key.owner,
    )
    if (legacy?.name) {
      await Feedback.collection.dropIndex(legacy.name)
      logger.info(`Dropped legacy index ${legacy.name}`)
    }
  } catch (err) {
    logger.warn('Index cleanup note:', err.message)
  }

  try {
    await Feedback.syncIndexes()
    await AnalysisJob.syncIndexes()
    await EvaluationSample.syncIndexes()
  } catch (err) {
    logger.warn('syncIndexes note:', err.message)
  }

  logger.info(
    `Tenancy migration: feedback=${fb.modifiedCount}, jobs=${jobs.modifiedCount}, samples=${samples.modifiedCount} → admin ${admin.email}`,
  )
}

module.exports = { migrateTenancy }
