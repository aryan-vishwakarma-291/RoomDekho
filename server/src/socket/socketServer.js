import { Server } from 'socket.io'
import { env } from '../config/env.js'
import { verifyFirebaseIdToken } from '../config/firebaseAdmin.js'
import { Enquiry } from '../models/Enquiry.js'
import { Message } from '../models/Message.js'
import { User } from '../models/User.js'
import {
  assertEnquiryAccess,
  emitEnquiryStatusUpdated,
  markEnquiryMessagesRead,
  persistMessage,
} from '../services/messageService.js'

const ALLOWED_SOCKET_ROLES = new Set(['renter', 'owner'])

function createSocketError(code, message) {
  const err = new Error(message)
  err.data = { code, message }
  return err
}

function sendAck(ack, payload) {
  if (typeof ack === 'function') {
    ack(payload)
  }
}

export function createSocketServer(
  httpServer,
  {
    verifyToken = verifyFirebaseIdToken,
    findUserByFirebaseUid = (uid) => User.findOne({ firebaseUid: uid }),
    EnquiryModel = Enquiry,
    MessageModel = Message,
    allowedOrigins = env.clientOrigins,
  } = {},
) {
  const io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true)
        }
        return callback(new Error(`Origin ${origin} is not allowed by CORS`))
      },
      credentials: true,
    },
  })

  // Authenticate every Socket.IO handshake using Firebase Admin SDK + MongoDB User.
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token
      if (typeof token !== 'string' || !token.trim()) {
        return next(createSocketError('AUTH_MISSING_TOKEN', 'Authentication token is required.'))
      }

      const decoded = await verifyToken(token.trim())
      if (!decoded?.uid) {
        return next(createSocketError('AUTH_INVALID_TOKEN', 'Invalid authentication token.'))
      }

      const user = await findUserByFirebaseUid(decoded.uid)
      if (!user) {
        return next(createSocketError('USER_NOT_FOUND', 'User profile not found.'))
      }
      if (user.status === 'suspended') {
        return next(createSocketError('ACCOUNT_SUSPENDED', 'Your account has been suspended.'))
      }
      if (!ALLOWED_SOCKET_ROLES.has(user.role)) {
        return next(createSocketError('FORBIDDEN', 'Messaging is available only for renters and owners.'))
      }

      socket.data.user = {
        _id: user._id,
        fullName: user.fullName || '',
        city: user.city || '',
        avatarUrl: user.avatarUrl || '',
        role: user.role,
      }
      return next()
    } catch (error) {
      if (error?.code === 'AUTH_NOT_CONFIGURED') {
        return next(createSocketError('AUTH_NOT_CONFIGURED', 'Authentication service is not configured.'))
      }
      return next(createSocketError('AUTH_INVALID_TOKEN', 'Invalid or expired authentication token.'))
    }
  })

  io.on('connection', (socket) => {
    const user = socket.data.user
    const userRoom = `user:${String(user._id)}`
    socket.join(userRoom)

    socket.on('conversation:join', async (payload = {}, ack) => {
      try {
        const enquiry = await assertEnquiryAccess(
          payload?.enquiryId,
          user._id,
          EnquiryModel,
        )
        const room = `enquiry:${String(enquiry._id)}`
        await socket.join(room)
        sendAck(ack, { ok: true, data: { enquiryId: String(enquiry._id) } })
      } catch (error) {
        sendAck(ack, {
          ok: false,
          error: {
            code: error.code || 'JOIN_FAILED',
            message: error.message || 'Could not join conversation.',
          },
        })
      }
    })

    socket.on('conversation:leave', async (payload = {}, ack) => {
      const enquiryId = String(payload?.enquiryId || '').trim()
      if (enquiryId) {
        await socket.leave(`enquiry:${enquiryId}`)
      }
      sendAck(ack, { ok: true, data: { enquiryId } })
    })

    socket.on('message:send', async (payload = {}, ack) => {
      try {
        // Strictly ignore any client-supplied senderId or recipientId; only extract allowed fields.
        const rawBody = {
          body: payload?.body,
          ...(payload?.clientMessageId !== undefined
            ? { clientMessageId: payload.clientMessageId }
            : {}),
        }

        const result = await persistMessage({
          enquiryId: payload?.enquiryId,
          user,
          rawBody,
          EnquiryModel,
          MessageModel,
        })

        if (!result.duplicate) {
          io.to(`enquiry:${result.enquiryId}`).emit('message:new', result.message)
          io.to(`user:${result.recipientId}`)
            .to(`user:${result.senderId}`)
            .emit('conversation:updated', {
              enquiryId: result.enquiryId,
              lastMessage: result.message,
              senderId: result.senderId,
              recipientId: result.recipientId,
              enquiryStatus: result.enquiryStatus,
              statusChanged: Boolean(result.statusChanged),
              conversationUnreadCount: result.conversationUnreadCount,
              recipientUnreadCount: result.recipientUnreadCount,
            })
          if (result.statusChanged) {
            emitEnquiryStatusUpdated(io, {
              enquiryId: result.enquiryId,
              status: result.enquiryStatus,
              previousStatus: result.previousStatus,
              ownerResponse: result.ownerResponse,
              renterId: result.renterId,
              ownerId: result.ownerId,
              updatedAt: result.enquiryUpdatedAt,
              source: 'message',
            })
          }
        }

        sendAck(ack, {
          ok: true,
          data: {
            message: result.message,
            duplicate: result.duplicate,
            enquiryStatus: result.enquiryStatus,
            statusChanged: Boolean(result.statusChanged),
          },
        })
      } catch (error) {
        sendAck(ack, {
          ok: false,
          error: {
            code: error.code || 'SEND_FAILED',
            message: error.message || 'Could not send message.',
          },
        })
      }
    })

    socket.on('conversation:read', async (payload = {}, ack) => {
      try {
        const result = await markEnquiryMessagesRead({
          enquiryId: payload?.enquiryId,
          userId: user._id,
          EnquiryModel,
          MessageModel,
        })

        if (result.modifiedCount > 0) {
          const readPayload = {
            enquiryId: result.enquiryId,
            readerId: result.readerId,
            readAt: result.readAt,
            modifiedCount: result.modifiedCount,
            readerUnreadCount: result.readerUnreadCount,
            conversationUnreadCount: result.conversationUnreadCount,
          }
          // Single chained emit deduplicates recipients present in multiple rooms.
          io.to(`enquiry:${result.enquiryId}`)
            .to(`user:${result.otherParticipantId}`)
            .to(`user:${result.readerId}`)
            .emit('messages:read', readPayload)
        }

        sendAck(ack, {
          ok: true,
          data: {
            enquiryId: result.enquiryId,
            readerId: result.readerId,
            modifiedCount: result.modifiedCount,
            readAt: result.readAt,
            readerUnreadCount: result.readerUnreadCount,
            conversationUnreadCount: result.conversationUnreadCount,
          },
        })
      } catch (error) {
        sendAck(ack, {
          ok: false,
          error: {
            code: error.code || 'READ_FAILED',
            message: error.message || 'Could not mark messages as read.',
          },
        })
      }
    })
  })

  return io
}
