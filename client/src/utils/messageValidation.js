export const MAX_MESSAGE_LENGTH = 2000

export function validateMessageDraft(text = '') {
  if (typeof text !== 'string') {
    return { valid: false, error: 'Message must be text.', body: '' }
  }
  const body = text.trim()
  if (body.length === 0) {
    return { valid: false, error: 'Please enter a message before sending.', body: '' }
  }
  if (body.length > MAX_MESSAGE_LENGTH) {
    return {
      valid: false,
      error: `Message must be at most ${MAX_MESSAGE_LENGTH} characters.`,
      body,
    }
  }
  return { valid: true, error: '', body }
}

export function generateClientMessageId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function formatMessageTime(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  const now = new Date()
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()

  if (sameDay) {
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
    })
  }
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}
