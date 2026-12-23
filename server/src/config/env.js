import dotenv from 'dotenv'

dotenv.config()

const rawOrigins = process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173'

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
  nodeEnv: process.env.NODE_ENV || 'development',
  isProduction: process.env.NODE_ENV === 'production',
  clientOrigins: rawOrigins
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  mongoUri: process.env.MONGODB_URI?.trim() || '',
  firebase: {
    projectId: process.env.FIREBASE_PROJECT_ID?.trim() || '',
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL?.trim() || '',
    privateKey: normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY),
  },
}

export function isFirebaseConfigured() {
  return Boolean(
    env.firebase.projectId &&
      env.firebase.clientEmail &&
      env.firebase.privateKey,
  )
}
