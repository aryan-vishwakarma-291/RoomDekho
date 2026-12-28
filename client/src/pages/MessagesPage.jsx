import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCheck,
  ExternalLink,
  Loader2,
  Lock,
  MessageCircle,
  RefreshCw,
  Send,
  User,
  Wifi,
  WifiOff,
} from 'lucide-react'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { useAuth } from '../context/AuthContext'
import { useMessages } from '../context/MessagesContext'
import {
  fetchConversationMessages,
  fetchConversations,
  markConversationRead,
  sendConversationMessage,
} from '../services/api'
import { ENQUIRY_STATUS_META } from '../utils/enquiryValidation'
import {
  formatMessageTime,
  generateClientMessageId,
  MAX_MESSAGE_LENGTH,
  validateMessageDraft,
} from '../utils/messageValidation'

function mergeMessage(list, incoming) {
  if (!incoming) return list
  const exists = list.some(
    (item) =>
      String(item.id) === String(incoming.id) ||
      (incoming.clientMessageId &&
        item.clientMessageId &&
        item.clientMessageId === incoming.clientMessageId),
  )
  if (exists) {
    return list.map((item) =>
      String(item.id) === String(incoming.id) ||
      (incoming.clientMessageId && item.clientMessageId === incoming.clientMessageId)
        ? { ...item, ...incoming }
        : item,
    )
  }
  return [...list, incoming]
}

export function MessagesPage() {
  const { enquiryId: routeEnquiryId } = useParams()
  const navigate = useNavigate()
  const { userProfile, getIdToken } = useAuth()
  const {
    socket,
    connected,
    connectionError,
    setUnreadCount,
    refreshUnreadCount,
    joinConversation,
    leaveConversation,
    sendSocketMessage,
    markSocketRead,
  } = useMessages()

  const myUserId = String(userProfile?.id || userProfile?._id || '')
  const connectedRef = useRef(connected)
  const routeEnquiryIdRef = useRef(routeEnquiryId)
  useEffect(() => {
    connectedRef.current = connected
    routeEnquiryIdRef.current = routeEnquiryId
  }, [connected, routeEnquiryId])

  const [conversations, setConversations] = useState([])
  const [convLoading, setConvLoading] = useState(true)
  const [convError, setConvError] = useState('')

  const [activeEnquiry, setActiveEnquiry] = useState(null)
  const [messages, setMessages] = useState([])
  const [msgPage, setMsgPage] = useState(1)
  const [hasMoreMessages, setHasMoreMessages] = useState(false)
  const [loadingOlder, setLoadingOlder] = useState(false)
  const [threadLoading, setThreadLoading] = useState(false)
  const [threadError, setThreadError] = useState('')

  const [draft, setDraft] = useState('')
  const [draftError, setDraftError] = useState('')
  const [sending, setSending] = useState(false)
  const [sendError, setSendError] = useState('')
  const pendingClientMsgIdRef = useRef('')
  const bottomRef = useRef(null)

  const loadConversations = useCallback(async () => {
    try {
      const token = await getIdToken()
      if (!token) throw new Error('Please log in again to load conversations.')
      const result = await fetchConversations(token, { page: 1, limit: 50 })
      setConversations(result.items)
      setUnreadCount(result.totalUnread)
      setConvError('')
    } catch (err) {
      setConvError(err?.message || 'Could not load conversations.')
    } finally {
      setConvLoading(false)
    }
  }, [getIdToken, setUnreadCount])

  useEffect(() => {
    let cancelled = false
    async function init() {
      try {
        const token = await getIdToken()
        if (!token || cancelled) return
        const result = await fetchConversations(token, { page: 1, limit: 50 })
        if (!cancelled) {
          setConversations(result.items)
          setUnreadCount(result.totalUnread)
          setConvError('')
        }
      } catch (err) {
        if (!cancelled) {
          setConvError(err?.message || 'Could not load conversations.')
        }
      } finally {
        if (!cancelled) setConvLoading(false)
      }
    }
    init()
    return () => {
      cancelled = true
    }
  }, [getIdToken, setUnreadCount])

  const markThreadRead = useCallback(
    async (targetEnquiryId) => {
      if (!targetEnquiryId) return
      try {
        let result = null
        if (connectedRef.current) {
          try {
            result = await markSocketRead(targetEnquiryId)
          } catch {
            // Fall back to REST if socket read ack fails or times out.
            const token = await getIdToken()
            if (token) {
              result = await markConversationRead(token, targetEnquiryId)
            }
          }
        } else {
          const token = await getIdToken()
          if (token) {
            result = await markConversationRead(token, targetEnquiryId)
          }
        }

        setConversations((prev) =>
          prev.map((item) =>
            String(item.enquiryId) === String(targetEnquiryId)
              ? { ...item, unreadCount: 0 }
              : item,
          ),
        )

        if (typeof result?.readerUnreadCount === 'number') {
          setUnreadCount(result.readerUnreadCount)
        } else {
          await refreshUnreadCount()
        }
      } catch {
        // Non-blocking: unread state will re-sync on next refresh/focus.
      }
    },
    [markSocketRead, getIdToken, setUnreadCount, refreshUnreadCount],
  )

  // Load selected conversation thread and mark incoming messages as read.
  // Intentionally omits `connected` from deps so socket connect never flickers or reloads the thread.
  useEffect(() => {
    if (!routeEnquiryId) {
      return undefined
    }

    let cancelled = false

    async function loadThread() {
      setThreadLoading(true)
      setThreadError('')
      setSendError('')
      setDraftError('')
      pendingClientMsgIdRef.current = ''
      try {
        const token = await getIdToken()
        if (!token || cancelled) return
        const result = await fetchConversationMessages(token, routeEnquiryId, {
          page: 1,
          limit: 30,
        })
        if (cancelled) return
        setActiveEnquiry(result.enquiry)
        setMessages(result.messages)
        setMsgPage(1)
        setHasMoreMessages(Boolean(result.pagination?.hasMore))
        await markThreadRead(routeEnquiryId)
      } catch (err) {
        if (!cancelled) {
          setActiveEnquiry(null)
          setMessages([])
          setThreadError(
            err?.message || 'Could not open this conversation.',
          )
        }
      } finally {
        if (!cancelled) setThreadLoading(false)
      }
    }

    loadThread()
    return () => {
      cancelled = true
    }
  }, [routeEnquiryId, getIdToken, markThreadRead])

  // Join/leave socket room whenever active enquiry or connection state changes (handles reconnects!).
  useEffect(() => {
    if (!routeEnquiryId || !socket || !connected) return undefined

    let active = true
    joinConversation(routeEnquiryId)
      .then(() => {
        if (active) {
          // Ensure any message that arrived just before room join is marked read cleanly.
          markThreadRead(routeEnquiryId)
        }
      })
      .catch(() => {
        // REST history remains available even if socket room join fails temporarily.
      })

    return () => {
      active = false
      leaveConversation(routeEnquiryId)
    }
  }, [routeEnquiryId, socket, connected, joinConversation, leaveConversation, markThreadRead])

  // Listen to real-time socket events.
  useEffect(() => {
    if (!socket) return undefined

    const handleMessageNew = (incoming) => {
      if (!incoming) return
      const incomingEnquiryId = String(incoming.enquiryId)
      const currentEnquiryId = routeEnquiryIdRef.current

      if (currentEnquiryId && incomingEnquiryId === String(currentEnquiryId)) {
        setMessages((prev) => mergeMessage(prev, incoming))
        if (String(incoming.recipientId) === myUserId) {
          markThreadRead(currentEnquiryId)
        }
      }
    }

    const handleConversationUpdated = (payload) => {
      if (!payload?.enquiryId || !payload?.lastMessage) return
      const targetId = String(payload.enquiryId)
      const currentEnquiryId = routeEnquiryIdRef.current
      const isActive = Boolean(currentEnquiryId && String(currentEnquiryId) === targetId)
      const isIncoming = String(payload.recipientId) === myUserId

      if (isIncoming && !isActive && typeof payload.recipientUnreadCount === 'number') {
        setUnreadCount(payload.recipientUnreadCount)
      }

      setConversations((prev) => {
        const exists = prev.some((item) => String(item.enquiryId) === targetId)
        if (!exists) {
          loadConversations()
          return prev
        }
        const updated = prev.map((item) => {
          if (String(item.enquiryId) !== targetId) return item
          let nextUnread = item.unreadCount || 0
          if (isActive && isIncoming) {
            nextUnread = 0
          } else if (isIncoming) {
            nextUnread =
              typeof payload.conversationUnreadCount === 'number'
                ? payload.conversationUnreadCount
                : (item.unreadCount || 0) + 1
          }
          return {
            ...item,
            lastMessage: payload.lastMessage,
            activityAt: payload.lastMessage.createdAt,
            unreadCount: nextUnread,
            ...(payload.enquiryStatus ? { status: payload.enquiryStatus } : {}),
          }
        })
        return [...updated].sort(
          (a, b) => new Date(b.activityAt).getTime() - new Date(a.activityAt).getTime(),
        )
      })

      if (isActive && payload.enquiryStatus) {
        setActiveEnquiry((prev) =>
          prev && String(prev.id) === targetId
            ? { ...prev, status: payload.enquiryStatus }
            : prev,
        )
      }

      if (isActive && isIncoming) {
        markThreadRead(targetId)
      }
    }

    const handleEnquiryStatusUpdated = (payload) => {
      if (!payload?.enquiryId || !payload?.status) return
      const targetId = String(payload.enquiryId)
      const currentEnquiryId = routeEnquiryIdRef.current

      setConversations((prev) =>
        prev.map((item) =>
          String(item.enquiryId) === targetId
            ? {
                ...item,
                status: payload.status,
                ownerResponse:
                  payload.ownerResponse !== undefined
                    ? payload.ownerResponse
                    : item.ownerResponse,
              }
            : item,
        ),
      )

      if (currentEnquiryId && String(currentEnquiryId) === targetId) {
        setActiveEnquiry((prev) =>
          prev && String(prev.id) === targetId
            ? {
                ...prev,
                status: payload.status,
                ownerResponse:
                  payload.ownerResponse !== undefined
                    ? payload.ownerResponse
                    : prev.ownerResponse,
                updatedAt: payload.updatedAt || prev.updatedAt,
              }
            : prev,
        )
      }
    }

    const handleMessagesRead = (payload) => {
      if (!payload?.enquiryId) return
      const targetId = String(payload.enquiryId)
      const currentEnquiryId = routeEnquiryIdRef.current

      if (String(payload.readerId) === myUserId) {
        setConversations((prev) =>
          prev.map((item) =>
            String(item.enquiryId) === targetId
              ? { ...item, unreadCount: 0 }
              : item,
          ),
        )
        if (typeof payload.readerUnreadCount === 'number') {
          setUnreadCount(payload.readerUnreadCount)
        }
      }

      if (currentEnquiryId && targetId === String(currentEnquiryId)) {
        setMessages((prev) =>
          prev.map((msg) =>
            String(msg.recipientId) === String(payload.readerId) && !msg.readAt
              ? { ...msg, readAt: payload.readAt }
              : msg,
          ),
        )
      }
    }

    socket.on('message:new', handleMessageNew)
    socket.on('conversation:updated', handleConversationUpdated)
    socket.on('messages:read', handleMessagesRead)
    socket.on('enquiry:statusUpdated', handleEnquiryStatusUpdated)

    return () => {
      socket.off('message:new', handleMessageNew)
      socket.off('conversation:updated', handleConversationUpdated)
      socket.off('messages:read', handleMessagesRead)
      socket.off('enquiry:statusUpdated', handleEnquiryStatusUpdated)
    }
  }, [socket, myUserId, markThreadRead, loadConversations, setUnreadCount])

  // Auto-scroll to newest message when messages change (skip when prepending older page).
  useEffect(() => {
    if (msgPage === 1 && !loadingOlder && bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth', block: 'end' })
    }
  }, [messages.length, msgPage, loadingOlder])

  const handleLoadOlder = async () => {
    if (!routeEnquiryId || loadingOlder || !hasMoreMessages) return
    setLoadingOlder(true)
    try {
      const nextPage = msgPage + 1
      const token = await getIdToken()
      if (!token) return
      const result = await fetchConversationMessages(token, routeEnquiryId, {
        page: nextPage,
        limit: 30,
      })
      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => String(m.id)))
        const older = result.messages.filter((m) => !existingIds.has(String(m.id)))
        return [...older, ...prev]
      })
      setMsgPage(nextPage)
      setHasMoreMessages(Boolean(result.pagination?.hasMore))
    } catch (err) {
      setSendError(err?.message || 'Could not load older messages.')
    } finally {
      setLoadingOlder(false)
    }
  }

  const handleSend = async (event) => {
    if (event) event.preventDefault()
    if (!routeEnquiryId || sending || activeEnquiry?.status === 'closed') return

    setSendError('')
    const validation = validateMessageDraft(draft)
    if (!validation.valid) {
      setDraftError(validation.error)
      return
    }
    setDraftError('')

    if (!pendingClientMsgIdRef.current) {
      pendingClientMsgIdRef.current = generateClientMessageId()
    }
    const clientMessageId = pendingClientMsgIdRef.current

    setSending(true)
    try {
      let sentMessage = null
      let sentEnquiryStatus = null
      if (connected) {
        const ackData = await sendSocketMessage({
          enquiryId: routeEnquiryId,
          body: validation.body,
          clientMessageId,
        })
        sentMessage = ackData?.message
        sentEnquiryStatus = ackData?.enquiryStatus || null
      } else {
        const token = await getIdToken()
        if (!token) throw new Error('Please log in again to send messages.')
        const restRes = await sendConversationMessage(token, routeEnquiryId, {
          body: validation.body,
          clientMessageId,
        })
        sentMessage = restRes?.message
        sentEnquiryStatus = restRes?.enquiryStatus || null
      }

      if (sentMessage) {
        setMessages((prev) => mergeMessage(prev, sentMessage))
        setConversations((prev) => {
          const updated = prev.map((item) =>
            String(item.enquiryId) === String(routeEnquiryId)
              ? {
                  ...item,
                  lastMessage: sentMessage,
                  activityAt: sentMessage.createdAt,
                  ...(sentEnquiryStatus ? { status: sentEnquiryStatus } : {}),
                }
              : item,
          )
          return [...updated].sort(
            (a, b) => new Date(b.activityAt).getTime() - new Date(a.activityAt).getTime(),
          )
        })
      }
      if (sentEnquiryStatus) {
        setActiveEnquiry((prev) =>
          prev && String(prev.id) === String(routeEnquiryId)
            ? { ...prev, status: sentEnquiryStatus }
            : prev,
        )
      }
      setDraft('')
      pendingClientMsgIdRef.current = ''
    } catch (err) {
      if (err?.code === 'ENQUIRY_CLOSED') {
        setActiveEnquiry((prev) =>
          prev && String(prev.id) === String(routeEnquiryId)
            ? { ...prev, status: 'closed' }
            : prev,
        )
        setConversations((prev) =>
          prev.map((item) =>
            String(item.enquiryId) === String(routeEnquiryId)
              ? { ...item, status: 'closed' }
              : item,
          ),
        )
      }
      setSendError(err?.message || 'Could not send message. Please try again.')
    } finally {
      setSending(false)
    }
  }

  const handleKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      handleSend()
    }
  }

  const activeConversationMeta = conversations.find(
    (item) => String(item.enquiryId) === String(routeEnquiryId),
  )
  const isClosed = activeEnquiry?.status === 'closed'
  const statusMeta =
    ENQUIRY_STATUS_META[activeEnquiry?.status] || ENQUIRY_STATUS_META.pending

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      {/* Header */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-700">
            <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Enquiry Messaging
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900">
            Messages
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              connected
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {connected ? (
              <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <WifiOff className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{connected ? 'Live' : 'Reconnecting'}</span>
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setConvLoading(true)
              loadConversations()
            }}
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${convLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </Button>
        </div>
      </div>

      {connectionError && !connected ? (
        <div
          role="status"
          className="mb-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <span>{connectionError} You can still read and send messages normally.</span>
        </div>
      ) : null}

      {/* Two-Pane Messaging Container */}
      <div className="grid min-h-[34rem] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-card md:grid-cols-[20rem_1fr] lg:grid-cols-[22rem_1fr]">
        {/* Left Pane: Conversation List */}
        <aside
          aria-label="Conversations"
          className={`flex flex-col border-b border-slate-200 md:border-r md:border-b-0 ${
            routeEnquiryId ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
              Enquiry Threads ({conversations.length})
            </h2>
          </div>

          <div className="flex-1 overflow-y-auto md:max-h-[38rem]">
            {convLoading ? (
              <div className="flex items-center gap-2 p-5 text-sm text-slate-600">
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Loading conversations...</span>
              </div>
            ) : convError ? (
              <div className="p-4 text-sm text-rose-800">
                <p>{convError}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setConvLoading(true)
                    loadConversations()
                  }}
                  className="mt-3"
                >
                  Retry
                </Button>
              </div>
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center">
                <p className="text-sm font-semibold text-slate-900">
                  No conversations yet
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Conversations appear automatically for every enquiry you send or
                  receive.
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  to={userProfile?.role === 'owner' ? '/owner/dashboard' : '/listings'}
                  className="mt-4"
                >
                  {userProfile?.role === 'owner' ? 'Owner Dashboard' : 'Browse rooms'}
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {conversations.map((conv) => {
                  const active = String(conv.enquiryId) === String(routeEnquiryId)
                  const convStatus =
                    ENQUIRY_STATUS_META[conv.status] || ENQUIRY_STATUS_META.pending
                  const preview = conv.lastMessage?.body || conv.initialMessage
                  return (
                    <li key={conv.enquiryId}>
                      <Link
                        to={`/messages/${conv.enquiryId}`}
                        aria-current={active ? 'page' : undefined}
                        className={`block px-4 py-3.5 transition-colors ${
                          active
                            ? 'border-l-4 border-brand-600 bg-brand-50/70'
                            : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900">
                              {conv.counterpart?.fullName || 'Participant'}
                            </p>
                            <p className="truncate text-xs font-medium text-brand-700">
                              {conv.listing?.title || 'Listing unavailable'}
                            </p>
                          </div>
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span className="text-[11px] tabular-nums text-slate-500">
                              {formatMessageTime(conv.activityAt)}
                            </span>
                            {conv.unreadCount > 0 ? (
                              <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold tabular-nums text-white">
                                {conv.unreadCount}
                              </span>
                            ) : null}
                          </div>
                        </div>

                        <div className="mt-1.5 flex items-center justify-between gap-2">
                          <p className="line-clamp-1 text-xs text-slate-600">
                            {preview}
                          </p>
                          <Badge tone={convStatus.tone} className="shrink-0">
                            {convStatus.label}
                          </Badge>
                        </div>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* Right Pane: Active Thread */}
        <div
          className={`flex min-h-[34rem] flex-col ${
            routeEnquiryId ? 'flex' : 'hidden md:flex'
          }`}
        >
          {!routeEnquiryId ? (
            <div className="flex flex-1 items-center justify-center p-8">
              <EmptyState
                icon={MessageCircle}
                title="Select a conversation"
                description="Choose an enquiry thread on the left to read message history and chat in real time."
              />
            </div>
          ) : threadLoading ? (
            <div className="flex flex-1 items-center justify-center gap-2 p-8 text-sm text-slate-600">
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
              <span>Opening conversation...</span>
            </div>
          ) : threadError ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <AlertCircle className="h-8 w-8 text-rose-600" aria-hidden="true" />
              <p className="mt-2 text-base font-bold text-slate-900">
                Could not open thread
              </p>
              <p className="mt-1 max-w-md text-sm text-slate-600">{threadError}</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/messages')}
                className="mt-4"
              >
                Back to Messages
              </Button>
            </div>
          ) : (
            <>
              {/* Thread Header */}
              <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3 sm:px-5">
                <div className="flex min-w-0 items-center gap-3">
                  <Link
                    to="/messages"
                    aria-label="Back to conversations"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 md:hidden"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-brand-700">
                    <User className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">
                      {activeConversationMeta?.counterpart?.fullName ||
                        (userProfile?.role === 'owner'
                          ? activeEnquiry?.renter?.fullName
                          : activeEnquiry?.owner?.fullName) ||
                        'Participant'}
                    </p>
                    {activeEnquiry?.listing ? (
                      activeEnquiry.listing.isAvailable ? (
                        <Link
                          to={`/listings/${activeEnquiry.listing.id}`}
                          className="inline-flex max-w-full items-center gap-1 truncate text-xs font-medium text-brand-700 hover:underline"
                        >
                          <span className="truncate">{activeEnquiry.listing.title}</span>
                          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                        </Link>
                      ) : (
                        <p className="truncate text-xs text-slate-600">
                          {activeEnquiry.listing.title}
                        </p>
                      )
                    ) : (
                      <p className="truncate text-xs text-slate-500">
                        Listing removed or unavailable
                      </p>
                    )}
                  </div>
                </div>

                <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
              </header>

              {/* Message Feed */}
              <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/50 p-4 sm:p-5 md:max-h-[28rem]">
                {hasMoreMessages ? (
                  <div className="flex justify-center">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleLoadOlder}
                      disabled={loadingOlder}
                    >
                      {loadingOlder ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : null}
                      <span>Load older messages</span>
                    </Button>
                  </div>
                ) : null}

                {/* Original Enquiry Context Card */}
                {activeEnquiry?.message ? (
                  <div className="mx-auto max-w-lg rounded-2xl border border-brand-200 bg-brand-50/70 p-3.5 text-center">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-800">
                      Original enquiry message
                    </p>
                    <p className="mt-1 whitespace-pre-line text-sm text-slate-800">
                      {activeEnquiry.message}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {formatMessageTime(activeEnquiry.createdAt)}
                    </p>
                  </div>
                ) : null}

                {messages.length === 0 ? (
                  <p className="py-6 text-center text-xs text-slate-500">
                    No chat messages yet. Send the first message below to continue this
                    enquiry.
                  </p>
                ) : (
                  <ul className="space-y-3">
                    {messages.map((msg) => {
                      const isMine = String(msg.senderId) === myUserId
                      return (
                        <li
                          key={msg.id || msg.clientMessageId}
                          className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[82%] rounded-2xl px-4 py-2.5 shadow-xs sm:max-w-[70%] ${
                              isMine
                                ? 'rounded-br-sm bg-brand-600 text-white'
                                : 'rounded-bl-sm border border-slate-200 bg-white text-slate-900'
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                              {msg.body}
                            </p>
                            <div
                              className={`mt-1 flex items-center justify-end gap-1 text-[10px] tabular-nums ${
                                isMine ? 'text-brand-100' : 'text-slate-400'
                              }`}
                            >
                              <span>{formatMessageTime(msg.createdAt)}</span>
                              {isMine ? (
                                msg.readAt ? (
                                  <CheckCheck
                                    className="h-3.5 w-3.5"
                                    aria-label="Read"
                                  />
                                ) : (
                                  <Check
                                    className="h-3.5 w-3.5"
                                    aria-label="Sent"
                                  />
                                )
                              ) : null}
                            </div>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Composer or Closed Banner */}
              <div className="border-t border-slate-200 bg-white p-4">
                {isClosed ? (
                  <div className="flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    <Lock className="h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
                    <span>
                      This enquiry is closed. Existing messages remain readable, but new
                      messages cannot be sent.
                    </span>
                  </div>
                ) : (
                  <form onSubmit={handleSend} noValidate className="space-y-2">
                    {sendError || draftError ? (
                      <p
                        role="alert"
                        className="flex items-center gap-1.5 text-xs font-medium text-rose-700"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{draftError || sendError}</span>
                      </p>
                    ) : null}
                    <div className="flex items-end gap-2.5">
                      <div className="min-w-0 flex-1">
                        <label htmlFor="chat-message-input" className="sr-only">
                          Write a message
                        </label>
                        <textarea
                          id="chat-message-input"
                          rows={2}
                          value={draft}
                          maxLength={MAX_MESSAGE_LENGTH}
                          onChange={(event) => {
                            setDraft(event.target.value)
                            pendingClientMsgIdRef.current = ''
                            if (draftError) setDraftError('')
                            if (sendError) setSendError('')
                          }}
                          onKeyDown={handleKeyDown}
                          placeholder="Write a message... (Enter to send, Shift+Enter for new line)"
                          className="w-full resize-none rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white"
                        />
                      </div>
                      <Button
                        type="submit"
                        variant="primary"
                        size="md"
                        disabled={sending}
                        className="min-h-11 shrink-0"
                      >
                        {sending ? (
                          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        ) : (
                          <Send className="h-4 w-4" aria-hidden="true" />
                        )}
                        <span className="hidden sm:inline">Send</span>
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  )
}
