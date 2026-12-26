import { io } from 'socket.io-client'

const DEFAULT_DEV_API_BASE_URL = 'http://localhost:5000/api'

export function resolveSocketUrl({
  rawSocketUrl = import.meta.env?.VITE_SOCKET_URL,
  rawApiBaseUrl = import.meta.env?.VITE_API_BASE_URL,
  isProd = Boolean(import.meta.env?.PROD),
} = {}) {
  const explicit =
    typeof rawSocketUrl === 'string'
      ? rawSocketUrl.trim().replace(/\/+$/, '')
      : ''
  if (explicit) return explicit

  if (isProd) {
    throw new Error(
      'Frontend configuration error: VITE_SOCKET_URL is required in production.',
    )
  }

  const apiBase =
    (typeof rawApiBaseUrl === 'string' ? rawApiBaseUrl.trim() : '') ||
    DEFAULT_DEV_API_BASE_URL
  return apiBase.replace(/\/api\/?$/i, '').replace(/\/+$/, '')
}

export function createMessagingSocket(getIdToken) {
  const socketUrl = resolveSocketUrl()
  return io(socketUrl, {
    autoConnect: true,
    withCredentials: true,
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
    auth: async (callback) => {
      try {
        const token = await getIdToken()
        callback({ token: token || '' })
      } catch {
        callback({ token: '' })
      }
    },
  })
}
