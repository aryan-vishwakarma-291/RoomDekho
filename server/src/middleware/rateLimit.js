import { rateLimit } from 'express-rate-limit'

export function createRateLimiter({
  windowMs,
  limit,
  code = 'RATE_LIMIT_EXCEEDED',
  message = 'Too many requests. Please slow down and try again later.',
  skip,
} = {}) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    ...(skip ? { skip } : {}),
    handler(_req, res) {
      res.status(429).json({
        success: false,
        error: {
          code,
          message,
        },
      })
    },
  })
}

// General API limiter: generous enough for normal browsing; skips health checks.
export const generalApiLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 300,
  code: 'RATE_LIMIT_EXCEEDED',
  message: 'Too many API requests from this IP. Please try again in a few minutes.',
  skip: (req) => req.path === '/health' || req.path === '/api/health',
})

// Stricter limiters for sensitive write operations.
export const authSyncLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 20,
  code: 'AUTH_RATE_LIMIT_EXCEEDED',
  message: 'Too many account sync attempts. Please wait a few minutes and try again.',
})

export const listingWriteLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 30,
  code: 'LISTING_RATE_LIMIT_EXCEEDED',
  message: 'Too many listing write requests. Please wait before creating or uploading again.',
})

export const enquiryWriteLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 15,
  code: 'ENQUIRY_RATE_LIMIT_EXCEEDED',
  message: 'Too many enquiry submissions. Please wait before sending another enquiry.',
})

export const messageWriteLimiter = createRateLimiter({
  windowMs: 60 * 1000, // 1 minute
  limit: 30,
  code: 'MESSAGE_RATE_LIMIT_EXCEEDED',
  message: 'Too many messages sent too quickly. Please pause briefly and try again.',
})

export const reportWriteLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  limit: 10,
  code: 'REPORT_RATE_LIMIT_EXCEEDED',
  message: 'Too many reports submitted recently. Please wait before submitting another.',
})
