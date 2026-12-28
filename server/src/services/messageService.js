import { Enquiry } from '../models/Enquiry.js'
import { Message, serializeMessage } from '../models/Message.js'
import { validateObjectId } from '../utils/listingValidation.js'
import { validateCreateMessageBody } from '../utils/messageValidation.js'

function createHttpError(statusCode, code, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  error.code = code
  return error
}

export function extractParticipantId(value) {
  if (!value) return ''
  if (typeof value === 'object' && value._id) {
    return value._id.toString()
  }
  return value.toString ? value.toString() : String(value)
}

export function isEnquiryParticipant(enquiry, userId) {
  const uid = String(userId || '')
  if (!uid || !enquiry) return false
  return (
    extractParticipantId(enquiry.renterId) === uid ||
    extractParticipantId(enquiry.ownerId) === uid
  )
}

export function getOtherParticipantId(enquiry, userId) {
  const uid = String(userId || '')
  const renterId = extractParticipantId(enquiry.renterId)
  const ownerId = extractParticipantId(enquiry.ownerId)
  return uid === renterId ? ownerId : renterId
}

export async function assertEnquiryAccess(
  enquiryId,
  userId,
  EnquiryModel = Enquiry,
  { populate = false } = {},
) {
  const validId = validateObjectId(String(enquiryId || ''), 'Enquiry ID')
  let query = EnquiryModel.findById(validId)
  if (populate && query?.populate) {
    query = query
      .populate(
        'listingId',
        'title category rent deposit location images availabilityStatus moderationStatus',
      )
      .populate('renterId', 'fullName city avatarUrl')
      .populate('ownerId', 'fullName city avatarUrl')
  }
  const enquiry = await query
  if (!enquiry) {
    throw createHttpError(404, 'ENQUIRY_NOT_FOUND', 'Conversation enquiry not found.')
  }
  if (!isEnquiryParticipant(enquiry, userId)) {
    throw createHttpError(
      403,
      'FORBIDDEN',
      'You do not have permission to access this conversation.',
    )
  }
  return enquiry
}

export function emitEnquiryStatusUpdated(io, payload) {
  if (!io || !payload?.enquiryId) return
  const eventPayload = {
    enquiryId: String(payload.enquiryId),
    status: payload.status,
    previousStatus: payload.previousStatus,
    ownerResponse: payload.ownerResponse ?? '',
    renterId: String(payload.renterId || ''),
    ownerId: String(payload.ownerId || ''),
    updatedAt: payload.updatedAt || new Date(),
    source: payload.source || 'manual',
  }
  // Single chained emit deduplicates sockets present in multiple rooms.
  io.to(`enquiry:${eventPayload.enquiryId}`)
    .to(`user:${eventPayload.renterId}`)
    .to(`user:${eventPayload.ownerId}`)
    .emit('enquiry:statusUpdated', eventPayload)
}

export async function persistMessage({
  enquiryId,
  user,
  rawBody,
  EnquiryModel = Enquiry,
  MessageModel = Message,
}) {
  const { body, clientMessageId } = validateCreateMessageBody(rawBody)
  const enquiry = await assertEnquiryAccess(enquiryId, user._id, EnquiryModel)

  if (enquiry.status === 'closed') {
    throw createHttpError(
      403,
      'ENQUIRY_CLOSED',
      'This enquiry is closed. Existing messages remain readable, but new messages cannot be sent.',
    )
  }

  const recipientId = getOtherParticipantId(enquiry, user._id)
  const renterId = extractParticipantId(enquiry.renterId)
  const ownerId = extractParticipantId(enquiry.ownerId)
  const isOwnerSender = ownerId === String(user._id)

  if (clientMessageId) {
    const existing = await MessageModel.findOne({
      enquiryId: enquiry._id,
      senderId: user._id,
      clientMessageId,
    })
    if (existing) {
      return {
        message: serializeMessage({
          _id: existing._id,
          enquiryId: existing.enquiryId,
          senderId: {
            _id: user._id,
            fullName: user.fullName,
            city: user.city || '',
            avatarUrl: user.avatarUrl || '',
          },
          recipientId: existing.recipientId,
          body: existing.body,
          clientMessageId: existing.clientMessageId,
          readAt: existing.readAt,
          createdAt: existing.createdAt,
        }),
        recipientId: String(recipientId),
        senderId: String(user._id),
        renterId,
        ownerId,
        enquiryId: String(enquiry._id),
        previousStatus: enquiry.status,
        enquiryStatus: enquiry.status,
        ownerResponse: enquiry.ownerResponse || '',
        enquiryUpdatedAt: enquiry.updatedAt || null,
        statusChanged: false,
        duplicate: true,
      }
    }
  }

  let created
  try {
    created = await MessageModel.create({
      enquiryId: enquiry._id,
      senderId: user._id,
      recipientId,
      body,
      clientMessageId,
      readAt: null,
    })
  } catch (error) {
    if (error?.code === 11000 && clientMessageId) {
      const existing = await MessageModel.findOne({
        enquiryId: enquiry._id,
        senderId: user._id,
        clientMessageId,
      })
      if (existing) {
        return {
          message: serializeMessage({
            _id: existing._id,
            enquiryId: existing.enquiryId,
            senderId: {
              _id: user._id,
              fullName: user.fullName,
              city: user.city || '',
              avatarUrl: user.avatarUrl || '',
            },
            recipientId: existing.recipientId,
            body: existing.body,
            clientMessageId: existing.clientMessageId,
            readAt: existing.readAt,
            createdAt: existing.createdAt,
          }),
          recipientId: String(recipientId),
          senderId: String(user._id),
          renterId,
          ownerId,
          enquiryId: String(enquiry._id),
          previousStatus: enquiry.status,
          enquiryStatus: enquiry.status,
          ownerResponse: enquiry.ownerResponse || '',
          enquiryUpdatedAt: enquiry.updatedAt || null,
          statusChanged: false,
          duplicate: true,
        }
      }
    }
    throw error
  }

  // First owner chat reply automatically promotes pending -> responded without touching Listing.availabilityStatus.
  const previousStatus = enquiry.status
  let enquiryStatus = enquiry.status
  let ownerResponse = enquiry.ownerResponse || ''
  let enquiryUpdatedAt = enquiry.updatedAt || created.createdAt
  let statusChanged = false

  if (isOwnerSender && enquiry.status === 'pending') {
    const transitioned = await EnquiryModel.findOneAndUpdate(
      { _id: enquiry._id, status: 'pending' },
      { $set: { status: 'responded' } },
      { new: true },
    )
    if (transitioned) {
      enquiryStatus = transitioned.status
      ownerResponse = transitioned.ownerResponse || ownerResponse
      enquiryUpdatedAt = transitioned.updatedAt || created.createdAt
      statusChanged = true
    } else {
      const latest = await EnquiryModel.findById(enquiry._id)
      if (latest) {
        enquiryStatus = latest.status
        ownerResponse = latest.ownerResponse || ownerResponse
        enquiryUpdatedAt = latest.updatedAt || enquiryUpdatedAt
      }
    }
  }

  const serialized = serializeMessage({
    _id: created._id,
    enquiryId: created.enquiryId,
    senderId: {
      _id: user._id,
      fullName: user.fullName,
      city: user.city || '',
      avatarUrl: user.avatarUrl || '',
    },
    recipientId: created.recipientId,
    body: created.body,
    clientMessageId: created.clientMessageId,
    readAt: created.readAt,
    createdAt: created.createdAt,
  })

  const [conversationUnreadCount, recipientUnreadCount] = await Promise.all([
    MessageModel.countDocuments({
      enquiryId: enquiry._id,
      recipientId,
      readAt: null,
    }),
    MessageModel.countDocuments({
      recipientId,
      readAt: null,
    }),
  ])

  return {
    message: serialized,
    recipientId: String(recipientId),
    senderId: String(user._id),
    renterId,
    ownerId,
    enquiryId: String(enquiry._id),
    previousStatus,
    enquiryStatus,
    ownerResponse,
    enquiryUpdatedAt,
    statusChanged,
    conversationUnreadCount,
    recipientUnreadCount,
    duplicate: false,
  }
}

export async function markEnquiryMessagesRead({
  enquiryId,
  userId,
  EnquiryModel = Enquiry,
  MessageModel = Message,
}) {
  const enquiry = await assertEnquiryAccess(enquiryId, userId, EnquiryModel)
  const readAt = new Date()

  const result = await MessageModel.updateMany(
    {
      enquiryId: enquiry._id,
      recipientId: userId,
      readAt: null,
    },
    {
      $set: { readAt },
    },
  )

  const readerUnreadCount = await MessageModel.countDocuments({
    recipientId: userId,
    readAt: null,
  })

  return {
    enquiryId: String(enquiry._id),
    readerId: String(userId),
    modifiedCount: result?.modifiedCount ?? 0,
    readAt,
    readerUnreadCount,
    conversationUnreadCount: 0,
    otherParticipantId: getOtherParticipantId(enquiry, userId),
  }
}

export async function getUnreadCountForUser({
  userId,
  MessageModel = Message,
}) {
  return MessageModel.countDocuments({
    recipientId: userId,
    readAt: null,
  })
}
