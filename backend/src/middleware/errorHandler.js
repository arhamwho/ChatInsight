const logger = require('../utils/logger')

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = err.statusCode || err.status || 500
  const payload = {
    success: false,
    message: err.message || 'Internal Server Error',
  }
  if (err.code) payload.code = err.code
  if (process.env.NODE_ENV === 'development' && err.stack) {
    payload.stack = err.stack
  }
  if (status >= 500) {
    logger.error(err.message, err.stack)
  }
  res.status(status).json(payload)
}

module.exports = errorHandler