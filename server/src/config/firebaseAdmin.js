import { cert, getApps, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { env, isFirebaseConfigured } from './env.js'

let firebaseApp = null

function createConfigError(message) {
  const error = new Error(message)
  error.statusCode = 503
  error.code = 'AUTH_NOT_CONFIGURED'
  return error
}

export function initializeFirebaseAdmin() {
  if (firebaseApp) {
    return firebaseApp
  }

  const existingApps = getApps()
  if (existingApps.length > 0) {
    firebaseApp = existingApps[0]
    return firebaseApp
  }

  if (!isFirebaseConfigured()) {
    if (env.isProduction) {
      throw createConfigError(
        'Firebase Admin SDK credentials are missing in production environment.',
      )
    }
    console.warn(
      '[firebase] FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, or FIREBASE_PRIVATE_KEY is not set. Admin SDK initialization deferred.',
    )
    return null
  }

  firebaseApp = initializeApp({
    credential: cert({
      projectId: env.firebase.projectId,
      clientEmail: env.firebase.clientEmail,
      privateKey: env.firebase.privateKey,
    }),
  })

  console.log('[firebase] Admin SDK initialized.')
  return firebaseApp
}

export function getFirebaseAuth() {
  const app = initializeFirebaseAdmin()
  if (!app) {
    throw createConfigError(
      'Authentication service is not configured on the server.',
    )
  }
  return getAuth(app)
}

export async function verifyFirebaseIdToken(idToken, { checkRevoked = true } = {}) {
  const auth = getFirebaseAuth()
  return auth.verifyIdToken(idToken, checkRevoked)
}
