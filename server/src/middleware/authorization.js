import { User } from '../models/User.js'
import { verifyFirebaseToken } from './auth.js'

function createHttpError(statusCode, code, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  error.code = code
  return error
}

export function createAttachUser({
  findUserByFirebaseUid = (uid) => User.findOne({ firebaseUid: uid }),
} = {}) {
  return async function attachUser(req, _res, next) {
    const uid = req.firebaseUser?.uid
    if (!uid) {
      return next(
        createHttpError(401, 'AUTH_MISSING_TOKEN', 'Authentication is required.'),
      )
    }

    try {
      const user = await findUserByFirebaseUid(uid)

      if (!user) {
        return next(
          createHttpError(
            404,
            'USER_NOT_FOUND',
            'User profile not found. Please complete account setup.',
          ),
        )
      }

      if (user.status === 'suspended') {
        return next(
          createHttpError(
            403,
            'ACCOUNT_SUSPENDED',
            'Your account has been suspended. Please contact support.',
          ),
        )
      }

      req.user = user
      return next()
    } catch (error) {
      return next(error)
    }
  }
}

export const attachUser = createAttachUser()

export const authenticate = [verifyFirebaseToken, attachUser]

export function requireRole(...allowedRoles) {
  return function roleGuard(req, _res, next) {
    if (!req.user) {
      return next(
        createHttpError(401, 'AUTH_MISSING_TOKEN', 'Authentication is required.'),
      )
    }

    if (req.user.status === 'suspended') {
      return next(
        createHttpError(
          403,
          'ACCOUNT_SUSPENDED',
          'Your account has been suspended. Please contact support.',
        ),
      )
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        createHttpError(
          403,
          'FORBIDDEN',
          'You do not have permission to access this resource.',
        ),
      )
    }

    return next()
  }
}
