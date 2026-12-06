const AppError = require('../utils/AppError')

function requireBody(fields) {
  return (req, res, next) => {
    const missing = fields.filter((f) => req.body[f] === undefined || req.body[f] === '')
    if (missing.length) {
      return next(new AppError(`Missing required fields: ${missing.join(', ')}`, 400))
    }
    next()
  }
}

function parseIntQuery(value, fallback) {
  const n = parseInt(value, 10)
  return Number.isNaN(n) ? fallback : n
}

module.exports = { requireBody, parseIntQuery }