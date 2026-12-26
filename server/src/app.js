import express from 'express'
import helmet from 'helmet'
import { corsMiddleware } from './config/cors.js'
import { env } from './config/env.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import { generalApiLimiter } from './middleware/rateLimit.js'
import adminRoutes from './routes/adminRoutes.js'
import enquiryRoutes from './routes/enquiryRoutes.js'
import favoriteRoutes from './routes/favoriteRoutes.js'
import healthRoutes from './routes/healthRoutes.js'
import listingRoutes from './routes/listingRoutes.js'
import messageRoutes from './routes/messageRoutes.js'
import reportRoutes from './routes/reportRoutes.js'
import userRoutes from './routes/userRoutes.js'

const app = express()

// Trust Render's single reverse-proxy hop in production so rate limiting uses the real client IP.
if (env.isProduction) {
  app.set('trust proxy', 1)
}

// Security headers with cross-origin resource policy compatible with Cloudinary images & separate frontend origin.
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
)

app.use(corsMiddleware)
app.use(express.json({ limit: '100kb' }))
app.use('/api', generalApiLimiter)

// API Routes
app.use('/api/health', healthRoutes)
app.use('/api/users', userRoutes)
app.use('/api/listings', listingRoutes)
app.use('/api/favorites', favoriteRoutes)
app.use('/api/enquiries', enquiryRoutes)
app.use('/api/messages', messageRoutes)
app.use('/api/reports', reportRoutes)
app.use('/api/admin', adminRoutes)

// Error Handling
app.use(notFoundHandler)
app.use(errorHandler)

export default app
