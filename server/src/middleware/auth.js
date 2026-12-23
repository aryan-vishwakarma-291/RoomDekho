import { verifyFirebaseIdToken } from '../config/firebaseAdmin.js'

export function extractBearerToken(authorizationHeader) {
  if (!authorizationHeader || typeof authorizationHeader !== 'string') {
    return { token: null, errorCode: 'AUTH_MISSING_TOKEN', message: 'Authorization header is required.' }
  }

  const parts = authorizationHeader.trim().split(/\s+/)
  if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
    return {
      token: null,
      errorCode: 'AUTH_INVALID_HEADER',
      message: 'Authorization header must use Bearer <token> format.',
    }
  }

  const token = parts[1].trim()
  if (!token) {
    return { token: null, errorCode: 'AUTH_MISSING_TOKEN', message: 'Firebase ID token is missing.' }
  }

  return { token, errorCode: null, message: null }
}

function mapFirebaseAuthError(error) {
  if (error?.code === 'AUTH_NOT_CONFIGURED') {
    return {
      statusCode: 503,
      code: 'AUTH_NOT_CONFIGURED',
      message: 'Authentication service is not configured on the server.',
    }
  }

  switch (error?.code) {
    case 'auth/id-token-expired':
      return {
        statusCode: 401,
        code: 'AUTH_TOKEN_EXPIRED',
        message: 'Firebase ID token has expired. Please sign in again.',
      }
    case 'auth/id-token-revoked':
      return {
        statusCode: 401,
        code: 'AUTH_TOKEN_REVOKED',
        message: 'Firebase ID token has been revoked. Please sign in again.',
      }
    case 'auth/argument-error':
    case 'auth/invalid-id-token':
    case 'auth/user-disabled':
    case 'auth/user-not-found':
      return {
        statusCode: 401,
        code: 'AUTH_INVALID_TOKEN',
        message: 'Invalid authentication token.',
      }
    default:
      return null
  }
}

export function createVerifyFirebaseToken({ verifyToken = verifyFirebaseIdToken } = {}) {
  return async function verifyFirebaseToken(req, _res, next) {
    const { token, errorCode, message } = extractBearerToken(req.headers.authorization)

    if (!token) {
      const error = new Error(message)
      error.statusCode = 401
      error.code = errorCode
      return next(error)
    }

    try {
      const decoded = await verifyToken(token)

      if (!decoded?.uid) {
        const error = new Error('Invalid authentication token payload.')
        error.statusCode = 401
        error.code = 'AUTH_INVALID_TOKEN'
        return next(error)
      }

      // Attach only verified identity fields from Firebase Admin SDK.
      // Application roles and suspension status are NEVER trusted from tokens/clients
      // and will be loaded from MongoDB in the next Phase 2 step.
      req.firebaseUser = {
        uid: decoded.uid,
        email: typeof decoded.email === 'string' ? decoded.email.toLowerCase() : null,
        emailVerified: Boolean(decoded.email_verified),
        name: typeof decoded.name === 'string' ? decoded.name : null,
        picture: typeof decoded.picture === 'string' ? decoded.picture : null,
      }

      return next()
    } catch (err) {
      const mapped = mapFirebaseAuthError(err)
      if (mapped) {
        const error = new Error(mapped.message)
        error.statusCode = mapped.statusCode
        error.code = mapped.code
        return next(error)
      }

      return next(err)
    }
  }
}

export const verifyFirebaseToken = createVerifyFirebaseToken()
