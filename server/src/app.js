import express from 'express'
import { corsMiddleware } from './config/cors.js'
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js'
import healthRoutes from './routes/healthRoutes.js'
import userRoutes from './routes/userRoutes.js'

const app = express()

app.use(corsMiddleware)
app.use(express.json({ limit: '100kb' }))

// API Routes
app.use('/api/health', healthRoutes)
app.use('/api/users', userRoutes)

// Error Handling
app.use(notFoundHandler)
app.use(errorHandler)

export default app
