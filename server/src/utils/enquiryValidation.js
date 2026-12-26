import { ENQUIRY_STATUSES } from '../models/Enquiry.js'
import { validateObjectId } from './listingValidation.js'

const CREATE_ALLOWED_FIELDS = new Set(['listingId', 'message', 'preferredMoveIn'])
const UPDATE_STATUS_ALLOWED_FIELDS = new Set(['status', 'ownerResponse'])

function createValidationError(message, code = 'VALIDATION_ERROR') {
  const error = new Error(message)
  error.statusCode = 400
  error.code = code
  return error
}

function assertPlainObject(value, label = 'Request body') {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw createValidationError(`${label} must be a JSON object.`)
  }
}

export function validateCreateEnquiryBody(body) {
  assertPlainObject(body)

  for (const key of Object.keys(body)) {
    if (!CREATE_ALLOWED_FIELDS.has(key)) {
      throw createValidationError(
        `Field "${key}" is not allowed when creating an enquiry.`,
        'UNKNOWN_FIELD',
      )
    }
  }

  const listingId = validateObjectId(body.listingId, 'Listing ID')

  if (typeof body.message !== 'string') {
    throw createValidationError('message must be a string.')
  }
  const message = body.message.trim()
  if (message.length < 10) {
    throw createValidationError('message must be at least 10 characters.')
  }
  if (message.length > 1000) {
    throw createValidationError('message must be at most 1000 characters.')
  }

  let preferredMoveIn = null
  if (
    Object.hasOwn(body, 'preferredMoveIn') &&
    body.preferredMoveIn !== null &&
    body.preferredMoveIn !== ''
  ) {
    if (typeof body.preferredMoveIn !== 'string') {
      throw createValidationError('preferredMoveIn must be a valid date string.')
    }
    const parsed = new Date(body.preferredMoveIn)
    if (Number.isNaN(parsed.getTime())) {
      throw createValidationError('preferredMoveIn must be a valid date.')
    }
    preferredMoveIn = parsed
  }

  return { listingId, message, preferredMoveIn }
}

export function validateUpdateEnquiryStatusBody(body) {
  assertPlainObject(body)

  for (const key of Object.keys(body)) {
    if (!UPDATE_STATUS_ALLOWED_FIELDS.has(key)) {
      throw createValidationError(
        `Field "${key}" cannot be updated on an enquiry.`,
        'UNKNOWN_FIELD',
      )
    }
  }

  if (typeof body.status !== 'string' || !ENQUIRY_STATUSES.includes(body.status.trim())) {
    throw createValidationError('status must be pending, responded, or closed.')
  }

  const updates = {
    status: body.status.trim(),
  }

  if (Object.hasOwn(body, 'ownerResponse')) {
    if (typeof body.ownerResponse !== 'string') {
      throw createValidationError('ownerResponse must be a string.')
    }
    const cleaned = body.ownerResponse.trim()
    if (cleaned.length > 1000) {
      throw createValidationError('ownerResponse must be at most 1000 characters.')
    }
    updates.ownerResponse = cleaned
  }

  return updates
}

export function parseEnquiryListQuery(query = {}) {
  const page = query.page !== undefined ? Number(query.page) : 1
  if (!Number.isInteger(page) || page < 1) {
    throw createValidationError('page must be a positive integer.')
  }

  const limit = query.limit !== undefined ? Number(query.limit) : 12
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw createValidationError('limit must be an integer between 1 and 50.')
  }

  let status = null
  if (query.status !== undefined && String(query.status).trim() !== '') {
    const cleaned = String(query.status).trim()
    if (!ENQUIRY_STATUSES.includes(cleaned)) {
      throw createValidationError('status must be pending, responded, or closed.')
    }
    status = cleaned
  }

  return { page, limit, status }
}
