import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { fetchUnreadMessageCount } from '../services/api'
import { createMessagingSocket } from '../services/socket'
import { useAuth } from './AuthContext'
import { MessagesContext } from './MessagesContext'

export function MessagesProvider({ children }) {
  const { isAuthenticated, userProfile, getIdToken } = useAuth()
  const role = userProfile?.role || ''
  const canMessage = Boolean(
    isAuthenticated && (role === 'renter' || role === 'owner'),
  )
  const userId = canMessage
    ? String(userProfile?.id || userProfile?._id || '')
    : ''

  const [unreadState, setUnreadState] = useState({ userId: '', count: 0 })
  const [connected, setConnected] = useState(false)
  const [connectionError, setConnectionError] = useState('')
  const [socketInstance, setSocketInstance] = useState(null)

  const socketRef = useRef(null)

  const applyUnreadCount = useCallback(
    (nextCount) => {
      if (!userId) return
      const normalized = Number(nextCount)
      if (!Number.isFinite(normalized) || normalized < 0) return
      setUnreadState({ userId, count: Math.floor(normalized) })
    },
    [userId],
  )

  const refreshUnreadCount = useCallback(async () => {
    if (!userId) return 0
    try {
      const token = await getIdToken()
      if (!token) return 0
      const count = await fetchUnreadMessageCount(token)
      setUnreadState({ userId, count })
      return count
    } catch {
      return 0
    }
  }, [userId, getIdToken])

  useEffect(() => {
    if (!userId) {
      return undefined
    }

    let cancelled = false
    const socket = createMessagingSocket(getIdToken)
    socketRef.current = socket

    const handleConnect = () => {
      if (cancelled) return
      setSocketInstance(socket)
      setConnected(true)
      setConnectionError('')
      refreshUnreadCount()
    }

    const handleDisconnect = () => {
      if (cancelled) return
      setConnected(false)
    }

    const handleConnectError = (err) => {
      if (cancelled) return
      setConnected(false)
      setConnectionError(
        err?.data?.message || err?.message || 'Real-time connection interrupted. Retrying...',
      )
    }

    const handleConversationUpdated = (payload) => {
      if (cancelled) return
      if (String(payload?.recipientId) !== userId) return
      if (typeof payload?.recipientUnreadCount === 'number') {
        applyUnreadCount(payload.recipientUnreadCount)
      } else {
        refreshUnreadCount()
      }
    }

    const handleMessagesRead = (payload) => {
      if (cancelled) return
      if (String(payload?.readerId) !== userId) return
      if (typeof payload?.readerUnreadCount === 'number') {
        applyUnreadCount(payload.readerUnreadCount)
      } else {
        refreshUnreadCount()
      }
    }

    socket.on('connect', handleConnect)
    socket.on('disconnect', handleDisconnect)
    socket.on('connect_error', handleConnectError)
    socket.on('conversation:updated', handleConversationUpdated)
    socket.on('messages:read', handleMessagesRead)

    // Initial unread count hydration even before socket handshake finishes.
    async function hydrateUnread() {
      try {
        const token = await getIdToken()
        if (!token || cancelled) return
        const count = await fetchUnreadMessageCount(token)
        if (!cancelled) {
          setUnreadState({ userId, count })
        }
      } catch {
        // Non-blocking: unread badge retries on socket connect.
      }
    }
    hydrateUnread()

    return () => {
      cancelled = true
      socket.off('connect', handleConnect)
      socket.off('disconnect', handleDisconnect)
      socket.off('connect_error', handleConnectError)
      socket.off('conversation:updated', handleConversationUpdated)
      socket.off('messages:read', handleMessagesRead)
      socket.disconnect()
      socketRef.current = null
    }
  }, [userId, getIdToken, refreshUnreadCount, applyUnreadCount])

  const emitWithAck = useCallback((event, payload, timeoutMs = 8000) => {
    return new Promise((resolve, reject) => {
      const socket = socketRef.current
      if (!socket || !socket.connected) {
        reject(new Error('Real-time connection is unavailable.'))
        return
      }
      socket.timeout(timeoutMs).emit(event, payload, (err, response) => {
        if (err) {
          reject(new Error('Request timed out. Please try again.'))
          return
        }
        if (response?.ok === false) {
          const error = new Error(response?.error?.message || 'Socket action failed.')
          error.code = response?.error?.code || 'SOCKET_ERROR'
          reject(error)
          return
        }
        resolve(response?.data ?? response)
      })
    })
  }, [])

  const joinConversation = useCallback(
    (enquiryId) => emitWithAck('conversation:join', { enquiryId }),
    [emitWithAck],
  )

  const leaveConversation = useCallback((enquiryId) => {
    const socket = socketRef.current
    if (socket?.connected && enquiryId) {
      socket.emit('conversation:leave', { enquiryId })
    }
  }, [])

  const sendSocketMessage = useCallback(
    ({ enquiryId, body, clientMessageId }) =>
      emitWithAck('message:send', { enquiryId, body, clientMessageId }),
    [emitWithAck],
  )

  const markSocketRead = useCallback(
    (enquiryId) => emitWithAck('conversation:read', { enquiryId }),
    [emitWithAck],
  )

  const unreadCount = userId && unreadState.userId === userId ? unreadState.count : 0

  const value = useMemo(
    () => ({
      socket: userId ? socketInstance : null,
      connected: userId ? connected : false,
      connectionError: userId ? connectionError : '',
      unreadCount,
      setUnreadCount: applyUnreadCount,
      refreshUnreadCount,
      joinConversation,
      leaveConversation,
      sendSocketMessage,
      markSocketRead,
    }),
    [
      userId,
      socketInstance,
      connected,
      connectionError,
      unreadCount,
      applyUnreadCount,
      refreshUnreadCount,
      joinConversation,
      leaveConversation,
      sendSocketMessage,
      markSocketRead,
    ],
  )

  return (
    <MessagesContext.Provider value={value}>
      {children}
    </MessagesContext.Provider>
  )
}
