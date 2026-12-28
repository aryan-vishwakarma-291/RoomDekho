export const ENQUIRY_STATUS_OPTIONS = [
  { value: 'pending', label: 'Pending' },
  { value: 'responded', label: 'Responded' },
  { value: 'closed', label: 'Closed' },
]

export function getAllowedOwnerStatusOptions(currentStatus) {
  if (currentStatus === 'responded') {
    return ENQUIRY_STATUS_OPTIONS.filter((opt) => opt.value !== 'pending')
  }
  if (currentStatus === 'closed') {
    return ENQUIRY_STATUS_OPTIONS.filter((opt) => opt.value === 'closed')
  }
  return ENQUIRY_STATUS_OPTIONS
}

export const ENQUIRY_STATUS_META = {
  pending: {
    label: 'Pending',
    tone: 'amber',
    description: 'Waiting for the property owner to respond.',
  },
  responded: {
    label: 'Responded',
    tone: 'brand',
    description: 'The property owner has responded to this enquiry.',
  },
  closed: {
    label: 'Closed',
    tone: 'neutral',
    description: 'This enquiry thread has been closed by the owner.',
  },
}

export function validateEnquiryForm({ message = '', preferredMoveIn = '' } = {}) {
  const errors = {}
  const cleanedMessage = String(message).trim()

  if (cleanedMessage.length < 10) {
    errors.message = 'Please write at least 10 characters so the owner has context.'
  } else if (cleanedMessage.length > 1000) {
    errors.message = 'Message must be at most 1000 characters.'
  }

  let normalizedDate = ''
  const rawDate = String(preferredMoveIn || '').trim()
  if (rawDate) {
    const parsed = new Date(`${rawDate}T00:00:00`)
    if (Number.isNaN(parsed.getTime())) {
      errors.preferredMoveIn = 'Enter a valid preferred move-in date.'
    } else {
      normalizedDate = rawDate
    }
  }

  if (Object.keys(errors).length > 0) {
    return { errors, payload: null }
  }

  return {
    errors: {},
    payload: {
      message: cleanedMessage,
      ...(normalizedDate ? { preferredMoveIn: normalizedDate } : {}),
    },
  }
}

export function validateOwnerEnquiryUpdate({ status = '', ownerResponse = '' } = {}) {
  const errors = {}
  const allowed = ENQUIRY_STATUS_OPTIONS.map((opt) => opt.value)
  if (!allowed.includes(status)) {
    errors.status = 'Select a valid status: pending, responded, or closed.'
  }

  const cleanedResponse = String(ownerResponse || '').trim()
  if (cleanedResponse.length > 1000) {
    errors.ownerResponse = 'Response note must be at most 1000 characters.'
  }

  if (Object.keys(errors).length > 0) {
    return { errors, payload: null }
  }

  return {
    errors: {},
    payload: {
      status,
      ownerResponse: cleanedResponse,
    },
  }
}
