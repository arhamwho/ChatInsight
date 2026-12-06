const jwt = require('jsonwebtoken')
const User = require('../models/User')
const AppError = require('../utils/AppError')
const asyncHandler = require('../utils/asyncHandler')

function signToken(user) {
  return jwt.sign(
    { id: user._id, role: user.role, email: user.email },
    process.env.JWT_SECRET || 'dev-secret',
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  )
}

const protect = asyncHandler(async (req, res, next) => {
  const auth = req.headers.authorization
  if (!auth || !auth.startsWith('Bearer ')) {
    throw new AppError('Not authorized', 401)
  }
  const token = auth.slice(7)
  let decoded
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret')
  } catch {
    throw new AppError('Invalid or expired token', 401)
  }
  const user = await User.findById(decoded.id).select('-passwordHash')
  if (!user) throw new AppError('User not found', 401)
  req.user = user
  next()
})

const optionalProtect = asyncHandler(async (req, res, next) => {
  const auth = req.headers.authorization
  if (!auth || !auth.startsWith('Bearer ')) {
    return next()
  }
  try {
    const token = auth.slice(7)
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret')
    const user = await User.findById(decoded.id).select('-passwordHash')
    if (user) req.user = user
  } catch {
    // ignore invalid optional token
  }
  next()
})

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return next(new AppError('Not authorized', 401))
    if (!roles.includes(req.user.role)) {
      return next(new AppError('Insufficient permissions', 403))
    }
    next()
  }
}

module.exports = { protect, optionalProtect, requireRole, signToken }