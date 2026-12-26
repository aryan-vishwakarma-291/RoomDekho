import mongoose from 'mongoose'
import {
  AVAILABILITY_STATUSES,
  LISTING_CATEGORIES,
} from '../models/Listing.js'

const PRIVILEGED_FIELDS = new Set([
  'ownerId',
  'moderationStatus',
  'moderationNote',
  'images',
  '_id',
  'id',
  'createdAt',
  'updatedAt',
])

const ALLOWED_LISTING_FIELDS = new Set([
  'title',
  'description',
  'category',
  'rent',
  'deposit',
  'location',
  'facilities',
  'availabilityStatus',
])

const ALLOWED_LOCATION_FIELDS = new Set([
  'city',
  'locality',
  'address',
  'coordinates',
])

const VALID_SORTS = new Set(['newest', 'price_asc', 'price_desc'])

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

function validateString(value, fieldName, { min = 0, max = 200 } = {}) {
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

function validateNonNegativeNumber(value, fieldName) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw createValidationError(`${fieldName} must be a non-negative finite number.`)
  }
  return value
}

function validateCoordinates(value) {
  assertPlainObject(value, 'location.coordinates')
  if (value.type !== 'Point') {
    throw createValidationError('location.coordinates.type must be "Point".')
  }
  if (!Array.isArray(value.coordinates) || value.coordinates.length !== 2) {
    throw createValidationError(
      'location.coordinates.coordinates must be [longitude, latitude].',
    )
  }
  const [lng, lat] = value.coordinates
  if (
    typeof lng !== 'number' ||
    typeof lat !== 'number' ||
    !Number.isFinite(lng) ||
    !Number.isFinite(lat) ||
    lng < -180 ||
    lng > 180 ||
    lat < -90 ||
    lat > 90
  ) {
    throw createValidationError(
      'Coordinates must contain valid longitude (-180..180) and latitude (-90..90).',
    )
  }
  return { type: 'Point', coordinates: [lng, lat] }
}

function validateFacilities(value) {
  if (!Array.isArray(value)) {
    throw createValidationError('facilities must be an array of strings.')
  }
  if (value.length > 20) {
    throw createValidationError('facilities cannot contain more than 20 items.')
  }

  const seen = new Set()
  const normalized = []
  for (const item of value) {
    const cleaned = validateString(item, 'facility item', { min: 1, max: 40 }).toLowerCase()
    if (!seen.has(cleaned)) {
      seen.add(cleaned)
      normalized.push(cleaned)
    }
  }
  return normalized
}

function validateLocation(location, { partial = false } = {}) {
  assertPlainObject(location, 'location')

  for (const key of Object.keys(location)) {
    if (!ALLOWED_LOCATION_FIELDS.has(key)) {
      throw createValidationError(`Field "location.${key}" is not allowed.`, 'UNKNOWN_FIELD')
    }
  }

  const result = {}

  if (!partial || Object.hasOwn(location, 'city')) {
    result.city = validateString(location.city, 'location.city', { min: 2, max: 60 })
  }

  if (!partial || Object.hasOwn(location, 'locality')) {
    result.locality = validateString(location.locality, 'location.locality', {
      min: 2,
      max: 100,
    })
  }

  if (Object.hasOwn(location, 'address')) {
    result.address = validateString(location.address, 'location.address', {
      min: 0,
      max: 250,
    })
  } else if (!partial) {
    result.address = ''
  }

  if (Object.hasOwn(location, 'coordinates') && location.coordinates !== undefined) {
    result.coordinates =
      location.coordinates === null ? null : validateCoordinates(location.coordinates)
  }

  return result
}

function checkFieldAllowlist(body) {
  assertPlainObject(body)
  for (const key of Object.keys(body)) {
    if (PRIVILEGED_FIELDS.has(key)) {
      throw createValidationError(
        `Field "${key}" cannot be set or modified directly.`,
        'FORBIDDEN_FIELD',
      )
    }
    if (!ALLOWED_LISTING_FIELDS.has(key)) {
      throw createValidationError(`Field "${key}" is not allowed.`, 'UNKNOWN_FIELD')
    }
  }
}

export function validateObjectId(id, label = 'Listing ID') {
  if (typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
    throw createValidationError(`Invalid ${label}.`, 'INVALID_ID')
  }
  return id
}

export function validateCreateListingBody(body) {
  checkFieldAllowlist(body)

  if (
    !Object.hasOwn(body, 'title') ||
    !Object.hasOwn(body, 'description') ||
    !Object.hasOwn(body, 'category') ||
    !Object.hasOwn(body, 'rent') ||
    !Object.hasOwn(body, 'deposit') ||
    !Object.hasOwn(body, 'location')
  ) {
    throw createValidationError(
      'title, description, category, rent, deposit, and location are required.',
    )
  }

  const category = validateString(body.category, 'category', { min: 2, max: 20 })
  if (!LISTING_CATEGORIES.includes(category)) {
    throw createValidationError('category must be room, pg, flat, or apartment.')
  }

  let availabilityStatus = 'available'
  if (Object.hasOwn(body, 'availabilityStatus') && body.availabilityStatus !== undefined) {
    availabilityStatus = validateString(body.availabilityStatus, 'availabilityStatus', {
      min: 2,
      max: 20,
    })
    if (!AVAILABILITY_STATUSES.includes(availabilityStatus)) {
      throw createValidationError(
        'availabilityStatus must be available, occupied, or paused.',
      )
    }
  }

  const location = validateLocation(body.location, { partial: false })
  if (location.coordinates === null) {
    delete location.coordinates
  }

  return {
    title: validateString(body.title, 'title', { min: 5, max: 120 }),
    description: validateString(body.description, 'description', { min: 20, max: 3000 }),
    category,
    rent: validateNonNegativeNumber(body.rent, 'rent'),
    deposit: validateNonNegativeNumber(body.deposit, 'deposit'),
    location,
    facilities: Object.hasOwn(body, 'facilities') ? validateFacilities(body.facilities) : [],
    availabilityStatus,
  }
}

export function validateUpdateListingBody(body) {
  checkFieldAllowlist(body)

  const setUpdates = {}
  const unsetUpdates = {}

  if (Object.hasOwn(body, 'title')) {
    setUpdates.title = validateString(body.title, 'title', { min: 5, max: 120 })
  }

  if (Object.hasOwn(body, 'description')) {
    setUpdates.description = validateString(body.description, 'description', {
      min: 20,
      max: 3000,
    })
  }

  if (Object.hasOwn(body, 'category')) {
    const category = validateString(body.category, 'category', { min: 2, max: 20 })
    if (!LISTING_CATEGORIES.includes(category)) {
      throw createValidationError('category must be room, pg, flat, or apartment.')
    }
    setUpdates.category = category
  }

  if (Object.hasOwn(body, 'rent')) {
    setUpdates.rent = validateNonNegativeNumber(body.rent, 'rent')
  }

  if (Object.hasOwn(body, 'deposit')) {
    setUpdates.deposit = validateNonNegativeNumber(body.deposit, 'deposit')
  }

  if (Object.hasOwn(body, 'facilities')) {
    setUpdates.facilities = validateFacilities(body.facilities)
  }

  if (Object.hasOwn(body, 'availabilityStatus')) {
    const status = validateString(body.availabilityStatus, 'availabilityStatus', {
      min: 2,
      max: 20,
    })
    if (!AVAILABILITY_STATUSES.includes(status)) {
      throw createValidationError(
        'availabilityStatus must be available, occupied, or paused.',
      )
    }
    setUpdates.availabilityStatus = status
  }

  if (Object.hasOwn(body, 'location')) {
    const location = validateLocation(body.location, { partial: true })
    if (Object.keys(location).length === 0) {
      throw createValidationError('location update must include at least one subfield.')
    }
    for (const [key, val] of Object.entries(location)) {
      if (key === 'coordinates' && val === null) {
        unsetUpdates['location.coordinates'] = ''
      } else {
        setUpdates[`location.${key}`] = val
      }
    }
  }

  if (Object.keys(setUpdates).length === 0 && Object.keys(unsetUpdates).length === 0) {
    throw createValidationError('Provide at least one editable listing field.')
  }

  return { setUpdates, unsetUpdates }
}

export function validateAvailabilityBody(body) {
  assertPlainObject(body)
  const keys = Object.keys(body)
  if (keys.length !== 1 || keys[0] !== 'availabilityStatus') {
    throw createValidationError('Request body must contain only availabilityStatus.')
  }

  const status = validateString(body.availabilityStatus, 'availabilityStatus', {
    min: 2,
    max: 20,
  })
  if (!AVAILABILITY_STATUSES.includes(status)) {
    throw createValidationError(
      'availabilityStatus must be available, occupied, or paused.',
    )
  }
  return status
}

export function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function parseListQuery(query = {}) {
  const filter = { moderationStatus: 'active' }

  const pageRaw = query.page !== undefined ? Number(query.page) : 1
  if (!Number.isInteger(pageRaw) || pageRaw < 1) {
    throw createValidationError('page must be a positive integer.')
  }

  const limitRaw = query.limit !== undefined ? Number(query.limit) : 12
  if (!Number.isInteger(limitRaw) || limitRaw < 1 || limitRaw > 50) {
    throw createValidationError('limit must be an integer between 1 and 50.')
  }

  if (query.category) {
    if (typeof query.category !== 'string' || !LISTING_CATEGORIES.includes(query.category)) {
      throw createValidationError('category must be room, pg, flat, or apartment.')
    }
    filter.category = query.category
  }

  if (query.availability) {
    if (
      typeof query.availability !== 'string' ||
      !AVAILABILITY_STATUSES.includes(query.availability)
    ) {
      throw createValidationError(
        'availability must be available, occupied, or paused.',
      )
    }
    filter.availabilityStatus = query.availability
  }

  if (query.city) {
    if (typeof query.city !== 'string') {
      throw createValidationError('city must be a string.')
    }
    const city = query.city.trim()
    if (city) {
      filter['location.city'] = new RegExp(`^${escapeRegex(city)}$`, 'i')
    }
  }

  if (query.locality) {
    if (typeof query.locality !== 'string') {
      throw createValidationError('locality must be a string.')
    }
    const locality = query.locality.trim()
    if (locality) {
      filter['location.locality'] = new RegExp(escapeRegex(locality), 'i')
    }
  }

  let minRent = null
  let maxRent = null
  if (query.minRent !== undefined && query.minRent !== '') {
    minRent = Number(query.minRent)
    if (!Number.isFinite(minRent) || minRent < 0) {
      throw createValidationError('minRent must be a non-negative number.')
    }
  }
  if (query.maxRent !== undefined && query.maxRent !== '') {
    maxRent = Number(query.maxRent)
    if (!Number.isFinite(maxRent) || maxRent < 0) {
      throw createValidationError('maxRent must be a non-negative number.')
    }
  }
  if (minRent !== null && maxRent !== null && minRent > maxRent) {
    throw createValidationError('minRent cannot be greater than maxRent.')
  }
  if (minRent !== null || maxRent !== null) {
    filter.rent = {}
    if (minRent !== null) filter.rent.$gte = minRent
    if (maxRent !== null) filter.rent.$lte = maxRent
  }

  if (query.facilities) {
    if (typeof query.facilities !== 'string') {
      throw createValidationError('facilities must be a comma-separated string.')
    }
    const list = query.facilities
      .split(',')
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean)
    if (list.length > 0) {
      filter.facilities = { $all: list }
    }
  }

  if (query.q) {
    if (typeof query.q !== 'string') {
      throw createValidationError('q must be a string.')
    }
    const q = query.q.trim().slice(0, 100)
    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i')
      filter.$or = [
        { title: regex },
        { description: regex },
        { 'location.city': regex },
        { 'location.locality': regex },
      ]
    }
  }

  const sortKey = query.sort ? String(query.sort) : 'newest'
  if (!VALID_SORTS.has(sortKey)) {
    throw createValidationError('sort must be newest, price_asc, or price_desc.')
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { rent: 1, createdAt: -1 },
    price_desc: { rent: -1, createdAt: -1 },
  }

  return {
    filter,
    sort: sortMap[sortKey],
    page: pageRaw,
    limit: limitRaw,
  }
}
