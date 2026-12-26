import {
  AVAILABILITY_STATUSES,
  LISTING_CATEGORIES,
  MODERATION_STATUSES,
} from '../models/Listing.js'
import { REPORT_STATUSES, REPORT_TARGET_TYPES } from '../models/Report.js'
import { USER_ROLES, USER_STATUSES } from '../models/User.js'

const ADMIN_REPORT_UPDATE_STATUSES = ['reviewed', 'resolved', 'dismissed']
const STATUS_BODY_FIELDS = new Set(['status'])
const MODERATION_BODY_FIELDS = new Set(['moderationStatus', 'moderationNote'])
const REPORT_UPDATE_BODY_FIELDS = new Set(['status', 'adminNote'])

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

function parsePagination(query = {}, defaultLimit = 20) {
  const page = query.page !== undefined ? Number(query.page) : 1
  if (!Number.isInteger(page) || page < 1) {
    throw createValidationError('page must be a positive integer.')
  }

  const limit = query.limit !== undefined ? Number(query.limit) : defaultLimit
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw createValidationError('limit must be an integer between 1 and 50.')
  }

  return { page, limit }
}

function parseSearch(value) {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') {
    throw createValidationError('q must be a string.')
  }
  return value.trim().slice(0, 100)
}

export function parseAdminUsersQuery(query = {}) {
  const { page, limit } = parsePagination(query, 20)
  const q = parseSearch(query.q)

  let role = ''
  if (query.role !== undefined && String(query.role).trim() !== '') {
    role = String(query.role).trim()
    if (!USER_ROLES.includes(role)) {
      throw createValidationError('role must be renter, owner, or admin.')
    }
  }

  let status = ''
  if (query.status !== undefined && String(query.status).trim() !== '') {
    status = String(query.status).trim()
    if (!USER_STATUSES.includes(status)) {
      throw createValidationError('status must be active or suspended.')
    }
  }

  return { page, limit, q, role, status }
}

export function validateUpdateUserStatusBody(body) {
  assertPlainObject(body)
  for (const key of Object.keys(body)) {
    if (!STATUS_BODY_FIELDS.has(key)) {
      throw createValidationError(
        `Field "${key}" cannot be updated through this endpoint.`,
        'UNKNOWN_FIELD',
      )
    }
  }

  if (typeof body.status !== 'string' || !USER_STATUSES.includes(body.status.trim())) {
    throw createValidationError('status must be active or suspended.')
  }

  return body.status.trim()
}

export function parseAdminListingsQuery(query = {}) {
  const { page, limit } = parsePagination(query, 20)
  const q = parseSearch(query.q)

  let moderationStatus = ''
  if (
    query.moderationStatus !== undefined &&
    String(query.moderationStatus).trim() !== ''
  ) {
    moderationStatus = String(query.moderationStatus).trim()
    if (!MODERATION_STATUSES.includes(moderationStatus)) {
      throw createValidationError(
        'moderationStatus must be active, hidden, or removed.',
      )
    }
  }

  let availabilityStatus = ''
  if (
    query.availabilityStatus !== undefined &&
    String(query.availabilityStatus).trim() !== ''
  ) {
    availabilityStatus = String(query.availabilityStatus).trim()
    if (!AVAILABILITY_STATUSES.includes(availabilityStatus)) {
      throw createValidationError(
        'availabilityStatus must be available, occupied, or paused.',
      )
    }
  }

  let category = ''
  if (query.category !== undefined && String(query.category).trim() !== '') {
    category = String(query.category).trim()
    if (!LISTING_CATEGORIES.includes(category)) {
      throw createValidationError(
        'category must be room, pg, flat, or apartment.',
      )
    }
  }

  let city = ''
  if (query.city !== undefined && String(query.city).trim() !== '') {
    if (typeof query.city !== 'string') {
      throw createValidationError('city must be a string.')
    }
    city = query.city.trim().slice(0, 60)
  }

  return { page, limit, q, moderationStatus, availabilityStatus, category, city }
}

export function validateModerationBody(body) {
  assertPlainObject(body)
  for (const key of Object.keys(body)) {
    if (!MODERATION_BODY_FIELDS.has(key)) {
      throw createValidationError(
        `Field "${key}" cannot be updated through moderation.`,
        'UNKNOWN_FIELD',
      )
    }
  }

  if (
    typeof body.moderationStatus !== 'string' ||
    !MODERATION_STATUSES.includes(body.moderationStatus.trim())
  ) {
    throw createValidationError(
      'moderationStatus must be active, hidden, or removed.',
    )
  }

  const updates = { moderationStatus: body.moderationStatus.trim() }

  if (Object.hasOwn(body, 'moderationNote')) {
    if (typeof body.moderationNote !== 'string') {
      throw createValidationError('moderationNote must be a string.')
    }
    const note = body.moderationNote.trim()
    if (note.length > 500) {
      throw createValidationError('moderationNote must be at most 500 characters.')
    }
    updates.moderationNote = note
  }

  return updates
}

export function parseAdminReportsQuery(query = {}) {
  const { page, limit } = parsePagination(query, 20)

  let status = ''
  if (query.status !== undefined && String(query.status).trim() !== '') {
    status = String(query.status).trim()
    if (!REPORT_STATUSES.includes(status)) {
      throw createValidationError(
        'status must be open, reviewed, resolved, or dismissed.',
      )
    }
  }

  let targetType = ''
  if (query.targetType !== undefined && String(query.targetType).trim() !== '') {
    targetType = String(query.targetType).trim()
    if (!REPORT_TARGET_TYPES.includes(targetType)) {
      throw createValidationError('targetType must be listing or user.')
    }
  }

  return { page, limit, status, targetType }
}

export function validateUpdateReportBody(body) {
  assertPlainObject(body)
  for (const key of Object.keys(body)) {
    if (!REPORT_UPDATE_BODY_FIELDS.has(key)) {
      throw createValidationError(
        `Field "${key}" cannot be updated on a report.`,
        'UNKNOWN_FIELD',
      )
    }
  }

  if (
    typeof body.status !== 'string' ||
    !ADMIN_REPORT_UPDATE_STATUSES.includes(body.status.trim())
  ) {
    throw createValidationError(
      'status must be reviewed, resolved, or dismissed.',
    )
  }

  const updates = { status: body.status.trim() }

  if (Object.hasOwn(body, 'adminNote')) {
    if (typeof body.adminNote !== 'string') {
      throw createValidationError('adminNote must be a string.')
    }
    const note = body.adminNote.trim()
    if (note.length > 1000) {
      throw createValidationError('adminNote must be at most 1000 characters.')
    }
    updates.adminNote = note
  }

  return updates
}
