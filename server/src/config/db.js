import mongoose from 'mongoose'
import { env } from './env.js'

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
}

export function getDatabaseStatus() {
  return READY_STATE_LABELS[mongoose.connection.readyState] || 'unknown'
}

export async function connectDB() {
  if (!env.mongoUri) {
    if (env.isProduction) {
      throw new Error('MONGODB_URI is required in production mode.')
    }
    console.warn('[db] MONGODB_URI is not set. Skipping MongoDB connection in development.')
    return false
  }

  try {
    await mongoose.connect(env.mongoUri)
    console.log(`[db] Connected to MongoDB (${mongoose.connection.name || 'default'})`)
    return true
  } catch (error) {
    console.error('[db] Failed to connect to MongoDB:', error.message)
    throw error
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close()
    console.log('[db] MongoDB connection closed.')
  }
}
