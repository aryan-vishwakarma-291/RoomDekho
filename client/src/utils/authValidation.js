const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /^[+\d][\d\s\-()]{6,19}$/

export function validateEmail(email) {
  const value = (email || '').trim()
  if (!value) return 'Email address is required.'
  if (!EMAIL_REGEX.test(value)) return 'Please enter a valid email address.'
  return ''
}

export function validatePassword(password, { isNew = false } = {}) {
  if (!password) return 'Password is required.'
  if (isNew && password.length < 6) {
    return 'Password must be at least 6 characters.'
  }
  return ''
}

export function validateFullName(name) {
  const value = (name || '').trim()
  if (!value) return 'Full name is required.'
  if (value.length < 2) return 'Full name must be at least 2 characters.'
  if (value.length > 80) return 'Full name must be at most 80 characters.'
  return ''
}

export function validatePhone(phone) {
  const value = (phone || '').trim()
  if (!value) return ''
  if (!PHONE_REGEX.test(value)) return 'Enter a valid phone number (7–20 digits).'
  return ''
}

export function validateCity(city) {
  const value = (city || '').trim()
  if (value.length > 60) return 'City must be at most 60 characters.'
  return ''
}

export function getRoleLabel(role) {
  if (role === 'owner') return 'Property Owner'
  if (role === 'admin') return 'Administrator'
  return 'Renter'
}
