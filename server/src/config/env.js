import dotenv from 'dotenv'

dotenv.config()

const DEFAULT_DEV_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173']

export function parseClientOrigins(rawValue, { isProduction = false } = {}) {
  const raw = typeof rawValue === 'string' ? rawValue : ''
  const parsed = raw
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean)

  if (parsed.length > 0) {
    return parsed
  }

  if (isProduction) {
    throw new Error(
      'CLIENT_ORIGIN environment variable is required in production.',
    )
  }

  return [...DEFAULT_DEV_ORIGINS]
}

const nodeEnv = process.env.NODE_ENV || 'development'
const isProduction = nodeEnv === 'production'

export function normalizePrivateKey(rawKey) {
  if (!rawKey || typeof rawKey !== 'string') return ''
  let key = rawKey.trim()
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1)
  }
  return key.replace(/\\n/g, '\n')
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv,
  isProduction,
  clientOrigins: parseClientOrigins(process.env.CLIENT_ORIGIN, { isProduction }),
  mongoUri: process.env.MONGODB_URI?.trim() || '',
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID?.trim() || '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL?.trim() || '',
    privateKey: normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY),
  },
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME?.trim() || '',
    apiKey: process.env.CLOUDINARY_API_KEY?.trim() || '',
    apiSecret: process.env.CLOUDINARY_API_SECRET?.trim() || '',
  },
}

export function isFirebaseConfigured() {
  return Boolean(
    env.firebase.projectId &&
      env.firebase.clientEmail &&
      env.firebase.privateKey,
  )
}

export function isCloudinaryConfigured() {
  return Boolean(
    env.cloudinary.cloudName &&
      env.cloudinary.apiKey &&
      env.cloudinary.apiSecret,
  )
}
