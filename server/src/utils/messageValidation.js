import { ENQUIRY_STATUSES } from '../models/Enquiry.js'

const ALLOWED_CREATE_FIELDS = new Set(['body', 'clientMessageId'])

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

export function validateCreateMessageBody(rawBody) {
  assertPlainObject(rawBody)

  for (const key of Object.keys(rawBody)) {
    if (!ALLOWED_CREATE_FIELDS.has(key)) {
      throw createValidationError(
        `Field "${key}" is not allowed when sending a message.`,
        'UNKNOWN_FIELD',
      )
    }
  }

  if (typeof rawBody.body !== 'string') {
    throw createValidationError('body must be a string.')
  }
  const body = rawBody.body.trim()
  if (body.length < 1) {
    throw createValidationError('Message cannot be empty.')
  }
  if (body.length > 2000) {
    throw createValidationError('Message must be at most 2000 characters.')
  }

  let clientMessageId = ''
  if (
    Object.hasOwn(rawBody, 'clientMessageId') &&
    rawBody.clientMessageId !== undefined &&
    rawBody.clientMessageId !== null
  ) {
    if (typeof rawBody.clientMessageId !== 'string') {
      throw createValidationError('clientMessageId must be a string.')
    }
    const cleaned = rawBody.clientMessageId.trim()
    if (cleaned.length > 80) {
      throw createValidationError('clientMessageId must be at most 80 characters.')
    }
    clientMessageId = cleaned
  }

  return { body, clientMessageId }
}

export function parseMessageHistoryQuery(query = {}) {
  const page = query.page !== undefined ? Number(query.page) : 1
  if (!Number.isInteger(page) || page < 1) {
    throw createValidationError('page must be a positive integer.')
  }

  const limit = query.limit !== undefined ? Number(query.limit) : 30
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw createValidationError('limit must be an integer between 1 and 50.')
  }

  return { page, limit }
}

export function parseConversationListQuery(query = {}) {
  const page = query.page !== undefined ? Number(query.page) : 1
  if (!Number.isInteger(page) || page < 1) {
    throw createValidationError('page must be a positive integer.')
  }

  const limit = query.limit !== undefined ? Number(query.limit) : 20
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
