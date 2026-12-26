import { env } from '../config/env.js'

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: `Route not found: ${req.method} ${req.originalUrl}`,
    },
  })
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || err.status || 500
  let code = err.code
  let message = err.message

  if (err.type === 'entity.parse.failed') {
    statusCode = 400
    code = 'INVALID_JSON'
    message = 'Malformed JSON payload.'
  } else if (err.type === 'entity.too.large') {
    statusCode = 413
    code = 'PAYLOAD_TOO_LARGE'
    message = 'Request payload is too large.'
  } else if (err.name === 'ValidationError') {
    statusCode = 400
    code = 'VALIDATION_ERROR'
    message = Object.values(err.errors || {})
      .map((item) => item.message)
      .join(' ') || 'Validation failed.'
  } else if (err.name === 'CastError') {
    statusCode = 400
    code = 'INVALID_ID'
    message = 'Invalid resource identifier.'
  } else if (err.code === 11000) {
    statusCode = 409
    code = 'CONFLICT'
    message = 'A record with that unique value already exists.'
  }

  const isServerError = statusCode >= 500

  if (isServerError) {
    console.error('[server] Unhandled error:', err.message)
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code: code || (isServerError ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR'),
      message:
        isServerError && env.isProduction
          ? 'An unexpected server error occurred.'
          : message || 'Request failed.',
    },
  })
}
