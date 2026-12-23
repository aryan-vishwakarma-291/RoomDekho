const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL?.trim() || 'http://localhost:5000/api'
).replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'REQUEST_ERROR' } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export async function apiRequest(path, { method = 'GET', token, body } = {}) {
  const headers = {}
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw new ApiError(
      'Could not reach the RoomDekho server. Make sure the backend is running and try again.',
      { status: 0, code: 'NETWORK_ERROR' },
    )
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok || payload?.success === false) {
    throw new ApiError(
      payload?.error?.message || `Request failed (${response.status}).`,
      {
        status: response.status,
        code: payload?.error?.code || 'REQUEST_ERROR',
      },
    )
  }

  return payload?.data ?? payload
}

export async function syncUserProfile(token, { fullName, role }) {
  const data = await apiRequest('/users/sync', {
    method: 'POST',
    token,
    body: { fullName, role },
  })
  return data.user
}

export async function fetchCurrentUser(token) {
  const data = await apiRequest('/users/me', {
    method: 'GET',
    token,
  })
  return data.user
}

export async function updateCurrentUserProfile(token, updates) {
  const data = await apiRequest('/users/me', {
    method: 'PATCH',
    token,
    body: updates,
  })
  return data.user
}
