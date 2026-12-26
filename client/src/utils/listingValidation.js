export const LISTING_CATEGORIES = ['room', 'pg', 'flat', 'apartment']

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB
export const MAX_IMAGES_PER_LISTING = 8

export function validateSelectedImages(fileList, currentCount = 0) {
  const files = Array.from(fileList || [])
  if (files.length === 0) {
    return { validFiles: [], error: '' }
  }

  const remaining = MAX_IMAGES_PER_LISTING - currentCount
  if (remaining <= 0) {
    return {
      validFiles: [],
      error: `Maximum ${MAX_IMAGES_PER_LISTING} images allowed per listing.`,
    }
  }

  const validFiles = []
  const errors = []

  for (const file of files) {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      errors.push(`"${file.name}" skipped — only JPEG, PNG, and WebP images are allowed.`)
      continue
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      errors.push(`"${file.name}" skipped — exceeds the 5 MB limit.`)
      continue
    }
    if (validFiles.length >= remaining) {
      errors.push(`Maximum ${MAX_IMAGES_PER_LISTING} images allowed per listing.`)
      break
    }
    validFiles.push(file)
  }

  return {
    validFiles,
    error: errors.join(' '),
  }
}

export function getListingImageUrls(listing) {
  if (Array.isArray(listing?.images) && listing.images.length > 0) {
    return listing.images
      .map((item) => (typeof item === 'string' ? item : item?.url))
      .filter(Boolean)
  }
  if (listing?.image) {
    return [listing.image]
  }
  return [getListingPlaceholderImage(listing?.category)]
}

export const AVAILABILITY_OPTIONS = [
  { value: 'available', label: 'Available' },
  { value: 'occupied', label: 'Occupied' },
  { value: 'paused', label: 'Paused' },
]

export const COMMON_FACILITIES = [
  'wifi',
  'ac',
  'parking',
  'meals',
  'laundry',
  'attached bath',
  'power backup',
  'furnished',
  'cctv',
  'ro water',
  'lift',
  'geyser',
  'balcony',
  'study desk',
]

const PLACEHOLDER_IMAGES = {
  room: '/images/sample-room.jpg',
  pg: '/images/sample-pg.jpg',
  flat: '/images/sample-flat.jpg',
  apartment: '/images/sample-apartment.jpg',
}

export function getListingPlaceholderImage(category) {
  return PLACEHOLDER_IMAGES[category] || PLACEHOLDER_IMAGES.room
}

export function formatFacilityLabel(facility) {
  return String(facility || '')
    .split(' ')
    .filter(Boolean)
    .map((word) =>
      word.toLowerCase() === 'wifi'
        ? 'Wi-Fi'
        : word.toLowerCase() === 'ac'
          ? 'AC'
          : word.toLowerCase() === 'cctv'
            ? 'CCTV'
            : word.toLowerCase() === 'ro'
              ? 'RO'
              : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(' ')
}

export function validateListingForm(values) {
  const errors = {}

  const title = (values.title || '').trim()
  if (title.length < 5) {
    errors.title = 'Title must be at least 5 characters.'
  } else if (title.length > 120) {
    errors.title = 'Title must be at most 120 characters.'
  }

  const description = (values.description || '').trim()
  if (description.length < 20) {
    errors.description = 'Description must be at least 20 characters.'
  } else if (description.length > 3000) {
    errors.description = 'Description must be at most 3000 characters.'
  }

  const category = (values.category || '').trim()
  if (!LISTING_CATEGORIES.includes(category)) {
    errors.category = 'Select a valid property category.'
  }

  const rentRaw = values.rent
  const rent = rentRaw === '' || rentRaw === null || rentRaw === undefined ? NaN : Number(rentRaw)
  if (!Number.isFinite(rent) || rent < 0) {
    errors.rent = 'Enter a valid monthly rent (0 or greater).'
  }

  const depositRaw = values.deposit
  const deposit =
    depositRaw === '' || depositRaw === null || depositRaw === undefined
      ? NaN
      : Number(depositRaw)
  if (!Number.isFinite(deposit) || deposit < 0) {
    errors.deposit = 'Enter a valid security deposit (0 or greater).'
  }

  const city = (values.city || '').trim()
  if (city.length < 2) {
    errors.city = 'City must be at least 2 characters.'
  } else if (city.length > 60) {
    errors.city = 'City must be at most 60 characters.'
  }

  const locality = (values.locality || '').trim()
  if (locality.length < 2) {
    errors.locality = 'Locality must be at least 2 characters.'
  } else if (locality.length > 100) {
    errors.locality = 'Locality must be at most 100 characters.'
  }

  const address = (values.address || '').trim()
  if (address.length > 250) {
    errors.address = 'Address must be at most 250 characters.'
  }

  const availabilityStatus = values.availabilityStatus || 'available'
  if (!AVAILABILITY_OPTIONS.some((opt) => opt.value === availabilityStatus)) {
    errors.availabilityStatus = 'Select a valid availability status.'
  }

  const selectedFacilities = Array.isArray(values.facilities)
    ? values.facilities
    : []
  const extraFacilities = String(values.customFacilities || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)

  const seen = new Set()
  const facilities = []
  for (const item of [...selectedFacilities, ...extraFacilities]) {
    const cleaned = String(item).trim().toLowerCase()
    if (!cleaned) continue
    if (cleaned.length > 40) {
      errors.facilities = 'Each facility name must be at most 40 characters.'
      break
    }
    if (!seen.has(cleaned)) {
      seen.add(cleaned)
      facilities.push(cleaned)
    }
  }
  if (facilities.length > 20) {
    errors.facilities = 'You can add up to 20 facilities per listing.'
  }

  if (Object.keys(errors).length > 0) {
    return { errors, payload: null }
  }

  return {
    errors: {},
    payload: {
      title,
      description,
      category,
      rent,
      deposit,
      location: {
        city,
        locality,
        address,
      },
      facilities,
      availabilityStatus,
    },
  }
}
