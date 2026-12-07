const express = require('express')
const asyncHandler = require('../utils/asyncHandler')
const { protect } = require('../middleware/auth')
const { upload } = require('../middleware/upload')
const importController = require('../controllers/importController')

const router = express.Router()

router.use(protect)

router.get('/jobs/recent', asyncHandler(importController.recentJobs))
router.post('/analyze-pending', asyncHandler(importController.startPendingAnalysis))
router.post('/csv', upload.single('file'), asyncHandler(importController.uploadCsv))
router.get('/:jobId/status', asyncHandler(importController.jobStatus))
router.post('/:jobId/start-analysis', asyncHandler(importController.startImportAnalysis))

module.exports = router
