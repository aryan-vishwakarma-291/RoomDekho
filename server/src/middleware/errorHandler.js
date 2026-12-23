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
  let statusCode = err.statusCode || 500
  let code = err.code
  let message = err.message

  if (err.name === 'ValidationError') {
    statusCode = 400
    code = 'VALIDATION_ERROR'
    message = Object.values(err.errors || {})
      .map((item) => item.message)
      .join(' ') || 'Validation failed.'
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
