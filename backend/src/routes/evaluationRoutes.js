const express = require('express')
const asyncHandler = require('../utils/asyncHandler')
const { protect } = require('../middleware/auth')
const evaluationController = require('../controllers/evaluationController')

const router = express.Router()

router.use(protect)

router.get('/benchmarks', asyncHandler(evaluationController.benchmarks))
router.post('/samples', asyncHandler(evaluationController.addSample))
router.get('/samples', asyncHandler(evaluationController.listSamples))
router.post('/run', asyncHandler(evaluationController.runEval))

module.exports = router
