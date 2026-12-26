const DEFAULT_DEV_API_BASE_URL = 'http://localhost:5000/api'

export function resolveApiBaseUrl({
  rawUrl = import.meta.env?.VITE_API_BASE_URL,
  isProd = Boolean(import.meta.env?.PROD),
} = {}) {
  const cleaned = typeof rawUrl === 'string' ? rawUrl.trim().replace(/\/+$/, '') : ''
  if (cleaned) {
    return cleaned
  }
  if (isProd) {
    throw new Error(
      'Frontend configuration error: VITE_API_BASE_URL is required in production.',
    )
  }
  return DEFAULT_DEV_API_BASE_URL
}

let API_BASE_URL = ''
let API_CONFIG_ERROR = ''

try {
  API_BASE_URL = resolveApiBaseUrl()
} catch (error) {
  API_CONFIG_ERROR = error.message
  console.error(`[config] ${error.message}`)
}

export class ApiError extends Error {
  constructor(message, { status = 500, code = 'REQUEST_ERROR' } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }
}

export async function apiRequest(path, { method = 'GET', token, body } = {}) {
  if (!API_BASE_URL) {
    throw new ApiError(
      API_CONFIG_ERROR ||
        'Frontend configuration error: VITE_API_BASE_URL is required in production.',
      { status: 500, code: 'CONFIG_ERROR' },
    )
  }

  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData
  const headers = {}
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  if (body !== undefined && !isFormData) {
    headers['Content-Type'] = 'application/json'
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body:
        body === undefined
          ? undefined
          : isFormData
            ? body
            : JSON.stringify(body),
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

export async function fetchListings(params = {}) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.set(key, String(value).trim())
    }
  }
  const qs = query.toString()
  const data = await apiRequest(qs ? `/listings?${qs}` : '/listings', {
    method: 'GET',
  })
  return {
    items: data.items || [],
    pagination: data.pagination || { page: 1, limit: 9, total: 0, totalPages: 1 },
  }
}

export async function fetchMyListings(token) {
  const data = await apiRequest('/listings/mine', {
    method: 'GET',
    token,
  })
  return data.items || []
}

export async function fetchListingById(id) {
  const data = await apiRequest(`/listings/${encodeURIComponent(id)}`, {
    method: 'GET',
  })
  return data.listing
}

export async function createListing(token, payload) {
  const data = await apiRequest('/listings', {
    method: 'POST',
    token,
    body: payload,
  })
  return data.listing
}

export async function updateListing(token, id, payload) {
  const data = await apiRequest(`/listings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    token,
    body: payload,
  })
  return data.listing
}

export async function updateListingAvailability(token, id, availabilityStatus) {
  const data = await apiRequest(
    `/listings/${encodeURIComponent(id)}/availability`,
    {
      method: 'PATCH',
      token,
      body: { availabilityStatus },
    },
  )
  return data.listing
}

export async function deleteListing(token, id) {
  return apiRequest(`/listings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  })
}

export async function uploadListingImages(token, id, files) {
  const formData = new FormData()
  for (const file of files) {
    formData.append('images', file)
  }
  return apiRequest(`/listings/${encodeURIComponent(id)}/images`, {
    method: 'POST',
    token,
    body: formData,
  })
}

export async function removeListingImage(token, id, publicId) {
  const data = await apiRequest(`/listings/${encodeURIComponent(id)}/images`, {
    method: 'DELETE',
    token,
    body: { publicId },
  })
  return data.listing
}

export async function fetchFavoriteIds(token) {
  const data = await apiRequest('/favorites/ids', {
    method: 'GET',
    token,
  })
  return Array.isArray(data.listingIds) ? data.listingIds : []
}

export async function fetchFavorites(token, { page = 1, limit = 9 } = {}) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })
  const data = await apiRequest(`/favorites?${query.toString()}`, {
    method: 'GET',
    token,
  })
  return {
    items: data.items || [],
    pagination: data.pagination || { page: 1, limit, total: 0, totalPages: 1 },
  }
}

export async function addFavorite(token, listingId) {
  const data = await apiRequest(`/favorites/${encodeURIComponent(listingId)}`, {
    method: 'POST',
    token,
  })
  return data.favorite
}

export async function removeFavorite(token, listingId) {
  return apiRequest(`/favorites/${encodeURIComponent(listingId)}`, {
    method: 'DELETE',
    token,
  })
}

export async function createEnquiry(token, payload) {
  const data = await apiRequest('/enquiries', {
    method: 'POST',
    token,
    body: payload,
  })
  return data.enquiry
}

export async function fetchSentEnquiries(token, params = {}) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.set(key, String(value).trim())
    }
  }
  const qs = query.toString()
  const data = await apiRequest(qs ? `/enquiries/sent?${qs}` : '/enquiries/sent', {
    method: 'GET',
    token,
  })
  return {
    items: data.items || [],
    pagination: data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 },
  }
}

export async function fetchReceivedEnquiries(token, params = {}) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.set(key, String(value).trim())
    }
  }
  const qs = query.toString()
  const data = await apiRequest(
    qs ? `/enquiries/received?${qs}` : '/enquiries/received',
    {
      method: 'GET',
      token,
    },
  )
  return {
    items: data.items || [],
    counts: data.counts || { total: 0, pending: 0, responded: 0, closed: 0 },
    pagination: data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 },
  }
}

export async function updateEnquiryStatus(token, id, payload) {
  const data = await apiRequest(
    `/enquiries/${encodeURIComponent(id)}/status`,
    {
      method: 'PATCH',
      token,
      body: payload,
    },
  )
  return data.enquiry
}

export async function fetchUnreadMessageCount(token) {
  const data = await apiRequest('/messages/unread-count', {
    method: 'GET',
    token,
  })
  return Number(data?.unreadCount) || 0
}

export async function fetchConversations(token, params = {}) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.set(key, String(value).trim())
    }
  }
  const qs = query.toString()
  const data = await apiRequest(
    qs ? `/messages/conversations?${qs}` : '/messages/conversations',
    {
      method: 'GET',
      token,
    },
  )
  return {
    items: data.items || [],
    totalUnread: Number(data.totalUnread) || 0,
    pagination: data.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 },
  }
}

export async function fetchConversationMessages(token, enquiryId, { page = 1, limit = 30 } = {}) {
  const query = new URLSearchParams({
    page: String(page),
    limit: String(limit),
  })
  const data = await apiRequest(
    `/messages/conversations/${encodeURIComponent(enquiryId)}/messages?${query.toString()}`,
    {
      method: 'GET',
      token,
    },
  )
  return {
    enquiry: data.enquiry || null,
    messages: data.messages || [],
    pagination: data.pagination || { page: 1, limit, total: 0, totalPages: 1, hasMore: false },
  }
}

export async function sendConversationMessage(token, enquiryId, payload) {
  return apiRequest(
    `/messages/conversations/${encodeURIComponent(enquiryId)}/messages`,
    {
      method: 'POST',
      token,
      body: payload,
    },
  )
}

export async function markConversationRead(token, enquiryId) {
  return apiRequest(
    `/messages/conversations/${encodeURIComponent(enquiryId)}/read`,
    {
      method: 'PATCH',
      token,
    },
  )
}

export async function submitReport(token, payload) {
  const data = await apiRequest('/reports', {
    method: 'POST',
    token,
    body: payload,
  })
  return data.report
}

function buildQueryString(params = {}) {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && String(value).trim() !== '') {
      query.set(key, String(value).trim())
    }
  }
  const qs = query.toString()
  return qs ? `?${qs}` : ''
}

export async function fetchAdminStats(token) {
  return apiRequest('/admin/stats', { method: 'GET', token })
}

export async function fetchAdminUsers(token, params = {}) {
  const data = await apiRequest(`/admin/users${buildQueryString(params)}`, {
    method: 'GET',
    token,
  })
  return {
    items: data.items || [],
    pagination: data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 },
  }
}

export async function updateAdminUserStatus(token, id, status) {
  const data = await apiRequest(`/admin/users/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    token,
    body: { status },
  })
  return data.user
}

export async function fetchAdminListings(token, params = {}) {
  const data = await apiRequest(`/admin/listings${buildQueryString(params)}`, {
    method: 'GET',
    token,
  })
  return {
    items: data.items || [],
    pagination: data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 },
  }
}

export async function updateAdminListingModeration(token, id, payload) {
  const data = await apiRequest(
    `/admin/listings/${encodeURIComponent(id)}/moderation`,
    {
      method: 'PATCH',
      token,
      body: payload,
    },
  )
  return data.listing
}

export async function deleteAdminListing(token, id) {
  return apiRequest(`/admin/listings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    token,
  })
}

export async function fetchAdminReports(token, params = {}) {
  const data = await apiRequest(`/admin/reports${buildQueryString(params)}`, {
    method: 'GET',
    token,
  })
  return {
    items: data.items || [],
    pagination: data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 },
  }
}

export async function updateAdminReport(token, id, payload) {
  const data = await apiRequest(`/admin/reports/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    token,
    body: payload,
  })
  return data.report
}
