const express = require('express')
const asyncHandler = require('../utils/asyncHandler')
const { protect } = require('../middleware/auth')
const aiController = require('../controllers/aiController')

const router = express.Router()

router.use(protect)

router.post('/analyze', asyncHandler(aiController.analyzeOne))
router.post('/analyze-batch', asyncHandler(aiController.analyzeBatch))
router.post('/generate-insights', asyncHandler(aiController.generateInsightsRoute))

module.exports = router
