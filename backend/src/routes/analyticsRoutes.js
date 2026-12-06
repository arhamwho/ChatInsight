const express = require('express')
const asyncHandler = require('../utils/asyncHandler')
const { protect } = require('../middleware/auth')
const analyticsController = require('../controllers/analyticsController')

const router = express.Router()

router.use(protect)

router.get('/overview', asyncHandler(analyticsController.overview))
router.get('/sentiment', asyncHandler(analyticsController.sentiment))
router.get('/topics', asyncHandler(analyticsController.topics))
router.get('/channels', asyncHandler(analyticsController.channels))
router.get('/trends', asyncHandler(analyticsController.trends))

module.exports = router