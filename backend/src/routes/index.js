const express = require('express')
const authRoutes = require('./authRoutes')
const feedbackRoutes = require('./feedbackRoutes')
const importRoutes = require('./importRoutes')
const analyticsRoutes = require('./analyticsRoutes')
const aiRoutes = require('./aiRoutes')
const reportRoutes = require('./reportRoutes')
const evaluationRoutes = require('./evaluationRoutes')
const { health } = require('../controllers/healthController')
const asyncHandler = require('../utils/asyncHandler')

const router = express.Router()

router.get('/health', asyncHandler(health))
router.use('/auth', authRoutes)
router.use('/feedback', feedbackRoutes)
router.use('/import', importRoutes)
router.use('/analytics', analyticsRoutes)
router.use('/ai', aiRoutes)
router.use('/reports', reportRoutes)
router.use('/evaluation', evaluationRoutes)

module.exports = router