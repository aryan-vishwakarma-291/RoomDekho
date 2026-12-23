import { isValidAvatarUrl, serializeUser, User } from '../models/User.js'
import { validateSyncBody, validateUpdateProfileBody } from '../utils/userValidation.js'

function createHttpError(statusCode, code, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  error.code = code
  return error
}

function deriveFallbackName(firebaseUser) {
  if (firebaseUser.name && firebaseUser.name.trim().length >= 2) {
    return firebaseUser.name.trim().slice(0, 80)
  }
  const emailPrefix = (firebaseUser.email || '').split('@')[0]?.trim() || ''
  if (emailPrefix.length >= 2) {
    return emailPrefix.slice(0, 80)
  }
  return 'RoomDekho User'
}

export function createUserController({ UserModel = User } = {}) {
  async function syncUser(req, res, next) {
    try {
      const { uid, email, picture } = req.firebaseUser || {}
      if (!uid) {
        return next(
          createHttpError(401, 'AUTH_MISSING_TOKEN', 'Authentication is required.'),
        )
      }
      if (!email) {
        return next(
          createHttpError(
            400,
            'EMAIL_REQUIRED',
            'A verified email address on the Firebase account is required.',
          ),
        )
      }

      const payload = validateSyncBody(req.body ?? {})

      const existingUser = await UserModel.findOne({ firebaseUid: uid })
      if (existingUser) {
        if (existingUser.status === 'suspended') {
          return next(
            createHttpError(
              403,
              'ACCOUNT_SUSPENDED',
              'Your account has been suspended. Please contact support.',
            ),
          )
        }

        // Never allow sync to overwrite role or status for an existing user.
        return res.status(200).json({
          success: true,
          message: 'User profile synchronized.',
          data: { user: serializeUser(existingUser) },
        })
      }

      const defaultAvatar = picture && isValidAvatarUrl(picture) ? picture : ''

      const createdUser = await UserModel.create({
        firebaseUid: uid,
        email,
        fullName: payload.fullName || deriveFallbackName(req.firebaseUser),
        phone: payload.phone ?? '',
        role: payload.role || 'renter',
        city: payload.city ?? '',
        avatarUrl: payload.avatarUrl ?? defaultAvatar,
        status: 'active',
      })

      return res.status(201).json({
        success: true,
        message: 'User profile created.',
        data: { user: serializeUser(createdUser) },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function getMe(req, res) {
    return res.status(200).json({
      success: true,
      data: { user: serializeUser(req.user) },
    })
  }

  async function updateMe(req, res, next) {
    try {
      const updates = validateUpdateProfileBody(req.body)

      const updatedUser = await UserModel.findByIdAndUpdate(
        req.user._id,
        { $set: updates },
        { new: true, runValidators: true },
      )

      if (!updatedUser) {
        return next(createHttpError(404, 'USER_NOT_FOUND', 'User profile not found.'))
      }

      return res.status(200).json({
        success: true,
        message: 'Profile updated successfully.',
        data: { user: serializeUser(updatedUser) },
      })
    } catch (error) {
      return next(error)
    }
  }

  return { syncUser, getMe, updateMe }
}

const defaultController = createUserController()

export const syncUser = defaultController.syncUser
export const getMe = defaultController.getMe
export const updateMe = defaultController.updateMe
