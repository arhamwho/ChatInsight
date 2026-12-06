const express = require('express')
const asyncHandler = require('../utils/asyncHandler')
const { protect } = require('../middleware/auth')
const authController = require('../controllers/authController')

const router = express.Router()

router.post('/register', asyncHandler(authController.register))
router.post('/login', asyncHandler(authController.login))
router.get('/me', protect, asyncHandler(authController.me))

module.exports = router