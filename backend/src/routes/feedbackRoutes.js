const express = require('express')
const asyncHandler = require('../utils/asyncHandler')
const { protect } = require('../middleware/auth')
const feedbackController = require('../controllers/feedbackController')

const router = express.Router()

router.use(protect)

router.get('/', asyncHandler(feedbackController.listFeedback))
router.get('/:id', asyncHandler(feedbackController.getFeedback))
router.post('/', asyncHandler(feedbackController.createFeedback))
router.delete('/:id', asyncHandler(feedbackController.deleteFeedback))
router.post('/:id/analyze', asyncHandler(feedbackController.analyzeFeedbackRoute))

module.exports = router