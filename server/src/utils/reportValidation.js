import { REPORT_REASONS, REPORT_TARGET_TYPES } from '../models/Report.js'
import { validateObjectId } from './listingValidation.js'

const CREATE_ALLOWED_FIELDS = new Set(['targetType', 'targetId', 'reason', 'details'])

function createValidationError(message, code = 'VALIDATION_ERROR') {
  const error = new Error(message)
  error.statusCode = 400
  error.code = code
  return error
}

function assertPlainObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw createValidationError('Request body must be a JSON object.')
  }
}

export function validateCreateReportBody(body) {
  assertPlainObject(body)

  for (const key of Object.keys(body)) {
    if (!CREATE_ALLOWED_FIELDS.has(key)) {
      throw createValidationError(
        `Field "${key}" is not allowed when submitting a report.`,
        'UNKNOWN_FIELD',
      )
    }
  }

  if (
    typeof body.targetType !== 'string' ||
    !REPORT_TARGET_TYPES.includes(body.targetType.trim())
  ) {
    throw createValidationError('targetType must be listing or user.')
  }
  const targetType = body.targetType.trim()

  const targetId = validateObjectId(
    body.targetId,
    targetType === 'listing' ? 'Listing ID' : 'User ID',
  )

  if (
    typeof body.reason !== 'string' ||
    !REPORT_REASONS.includes(body.reason.trim())
  ) {
    throw createValidationError('Select a valid report reason.')
  }
  const reason = body.reason.trim()

  let details = ''
  if (Object.hasOwn(body, 'details') && body.details !== undefined && body.details !== null) {
    if (typeof body.details !== 'string') {
      throw createValidationError('details must be a string.')
    }
    details = body.details.trim()
    if (details.length > 1000) {
      throw createValidationError('details must be at most 1000 characters.')
    }
  }

  if (reason === 'other' && details.length < 10) {
    throw createValidationError(
      'Please provide at least 10 characters of details when selecting "Other".',
    )
  }

  return {
    targetType,
    targetId,
    reason,
    details,
  }
}
