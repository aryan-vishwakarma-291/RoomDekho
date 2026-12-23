import cors from 'cors'
import { env } from './env.js'

export const corsMiddleware = cors({
  origin(origin, callback) {
    // Allow non-browser requests (e.g., health checks, curl, server-to-server)
    if (!origin) {
      return callback(null, true)
    }

    if (env.clientOrigins.includes(origin)) {
      return callback(null, true)
    }

    const error = new Error(`Origin ${origin} is not allowed by CORS`)
    error.statusCode = 403
    error.code = 'CORS_FORBIDDEN'
    return callback(error)
  },
  credentials: true,
})
