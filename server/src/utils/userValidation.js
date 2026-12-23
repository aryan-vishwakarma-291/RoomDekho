import { isValidAvatarUrl, SELF_ASSIGNABLE_ROLES } from '../models/User.js'

const PHONE_REGEX = /^[+\d][\d\s\-()]{6,19}$/
const PRIVILEGED_FIELDS = new Set(['role', 'status', 'firebaseUid', 'email', '_id', 'id'])
const EDITABLE_PROFILE_FIELDS = ['fullName', 'phone', 'city', 'avatarUrl']

function createValidationError(message, code = 'VALIDATION_ERROR') {
  const error = new Error(message)
  error.statusCode = 400
  error.code = code
  return error
}

function assertPlainObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createValidationError('Request body must be a JSON object.')
  }
}

function validateStringField(value, fieldName, { min = 0, max = 200 } = {}) {
  if (typeof value !== 'string') {
    throw createValidationError(`${fieldName} must be a string.`)
  }
  const trimmed = value.trim()
  if (trimmed.length < min) {
    throw createValidationError(`${fieldName} must be at least ${min} characters.`)
  }
  if (trimmed.length > max) {
    throw createValidationError(`${fieldName} must be at most ${max} characters.`)
  }
  return trimmed
}

export function validateSyncBody(body = {}) {
  assertPlainObject(body)

  for (const field of ['status', 'firebaseUid', 'email', '_id', 'id']) {
    if (Object.hasOwn(body, field)) {
      throw createValidationError(
        `Field "${field}" cannot be supplied by the client.`,
        'FORBIDDEN_FIELD',
      )
    }
  }

  const result = {}

  if (Object.hasOwn(body, 'role') && body.role !== undefined) {
    if (typeof body.role !== 'string' || !SELF_ASSIGNABLE_ROLES.includes(body.role)) {
      throw createValidationError(
        'Initial role must be either "renter" or "owner".',
        'INVALID_ROLE',
      )
    }
    result.role = body.role
  }

  if (Object.hasOwn(body, 'fullName') && body.fullName !== undefined) {
    result.fullName = validateStringField(body.fullName, 'fullName', { min: 2, max: 80 })
  }

  if (Object.hasOwn(body, 'phone') && body.phone !== undefined) {
    const phone = validateStringField(body.phone, 'phone', { min: 0, max: 20 })
    if (phone !== '' && !PHONE_REGEX.test(phone)) {
      throw createValidationError('Phone number format is invalid.')
    }
    result.phone = phone
  }

  if (Object.hasOwn(body, 'city') && body.city !== undefined) {
    result.city = validateStringField(body.city, 'city', { min: 0, max: 60 })
  }

  if (Object.hasOwn(body, 'avatarUrl') && body.avatarUrl !== undefined) {
    const avatarUrl = validateStringField(body.avatarUrl, 'avatarUrl', { min: 0, max: 500 })
    if (!isValidAvatarUrl(avatarUrl)) {
      throw createValidationError('avatarUrl must be a valid http or https URL.')
    }
    result.avatarUrl = avatarUrl
  }

  return result
}

export function validateUpdateProfileBody(body) {
  assertPlainObject(body)

  for (const key of Object.keys(body)) {
    if (PRIVILEGED_FIELDS.has(key)) {
      throw createValidationError(
        `Field "${key}" cannot be modified through this endpoint.`,
        'FORBIDDEN_FIELD',
      )
    }
    if (!EDITABLE_PROFILE_FIELDS.includes(key)) {
      throw createValidationError(`Field "${key}" is not allowed.`, 'UNKNOWN_FIELD')
    }
  }

  const updates = {}

  if (Object.hasOwn(body, 'fullName')) {
    updates.fullName = validateStringField(body.fullName, 'fullName', { min: 2, max: 80 })
  }

  if (Object.hasOwn(body, 'phone')) {
    const phone = validateStringField(body.phone, 'phone', { min: 0, max: 20 })
    if (phone !== '' && !PHONE_REGEX.test(phone)) {
      throw createValidationError('Phone number format is invalid.')
    }
    updates.phone = phone
  }

  if (Object.hasOwn(body, 'city')) {
    updates.city = validateStringField(body.city, 'city', { min: 0, max: 60 })
  }

  if (Object.hasOwn(body, 'avatarUrl')) {
    const avatarUrl = validateStringField(body.avatarUrl, 'avatarUrl', { min: 0, max: 500 })
    if (!isValidAvatarUrl(avatarUrl)) {
      throw createValidationError('avatarUrl must be a valid http or https URL.')
    }
    updates.avatarUrl = avatarUrl
  }

  if (Object.keys(updates).length === 0) {
    throw createValidationError(
      'Provide at least one editable field: fullName, phone, city, or avatarUrl.',
    )
  }

  return updates
}
