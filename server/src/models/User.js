import mongoose from 'mongoose'

export const USER_ROLES = ['renter', 'owner', 'admin']
export const SELF_ASSIGNABLE_ROLES = ['renter', 'owner']
export const USER_STATUSES = ['active', 'suspended']

const PHONE_REGEX = /^[+\d][\d\s\-()]{6,19}$/

export function isValidAvatarUrl(value) {
  if (value === '' || value == null) return true
  if (typeof value !== 'string') return false
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

const userSchema = new mongoose.Schema(
  {
    firebaseUid: {
      type: String,
      required: [true, 'Firebase UID is required.'],
      unique: true,
      trim: true,
      index: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required.'],
      trim: true,
      minlength: [2, 'Full name must be at least 2 characters.'],
      maxlength: [80, 'Full name must be at most 80 characters.'],
    },
    phone: {
      type: String,
      default: '',
      trim: true,
      validate: {
        validator: (value) => value === '' || PHONE_REGEX.test(value),
        message: 'Phone number format is invalid.',
      },
    },
    role: {
      type: String,
      required: true,
      enum: {
        values: USER_ROLES,
        message: 'Role must be renter, owner, or admin.',
      },
      default: 'renter',
    },
    city: {
      type: String,
      default: '',
      trim: true,
      maxlength: [60, 'City must be at most 60 characters.'],
    },
    avatarUrl: {
      type: String,
      default: '',
      trim: true,
      validate: {
        validator: isValidAvatarUrl,
        message: 'Avatar URL must be a valid http or https URL.',
      },
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: USER_STATUSES,
        message: 'Status must be active or suspended.',
      },
      default: 'active',
    },
  },
  {
    timestamps: true,
  },
)

userSchema.index({ role: 1, status: 1 })

export function serializeUser(user) {
  if (!user) return null
  return {
    id: user._id?.toString ? user._id.toString() : user.id,
    firebaseUid: user.firebaseUid,
    email: user.email,
    fullName: user.fullName,
    phone: user.phone || '',
    role: user.role,
    city: user.city || '',
    avatarUrl: user.avatarUrl || '',
    status: user.status,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

export const User = mongoose.models.User || mongoose.model('User', userSchema)
