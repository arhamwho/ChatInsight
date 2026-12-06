const express = require('express')
const asyncHandler = require('../utils/asyncHandler')
const { protect } = require('../middleware/auth')
const reportController = require('../controllers/reportController')

const router = express.Router()

router.use(protect)

router.post('/generate', asyncHandler(reportController.generate))
router.get('/', asyncHandler(reportController.list))
router.get('/:id', asyncHandler(reportController.getOne))
router.get('/:id/pdf', asyncHandler(reportController.downloadPdf))

module.exports = router
