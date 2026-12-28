import { Enquiry, serializeEnquiry } from '../models/Enquiry.js'
import { Message, serializeMessage } from '../models/Message.js'
import {
  assertEnquiryAccess,
  emitEnquiryStatusUpdated,
  extractParticipantId,
  getUnreadCountForUser,
  markEnquiryMessagesRead,
  persistMessage,
} from '../services/messageService.js'
import {
  parseConversationListQuery,
  parseMessageHistoryQuery,
} from '../utils/messageValidation.js'

function emitMessageEvents(io, result) {
  if (!io || result.duplicate) return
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

function emitReadEvent(io, result) {
  if (!io || result.modifiedCount <= 0) return
  const payload = {
    enquiryId: result.enquiryId,
    readerId: result.readerId,
    readAt: result.readAt,
    modifiedCount: result.modifiedCount,
    readerUnreadCount: result.readerUnreadCount,
    conversationUnreadCount: result.conversationUnreadCount,
  }
  // Single chained emit deduplicates sockets present in multiple rooms.
  io.to(`enquiry:${result.enquiryId}`)
    .to(`user:${result.otherParticipantId}`)
    .to(`user:${result.readerId}`)
    .emit('messages:read', payload)
}

export function createMessageController({
  EnquiryModel = Enquiry,
  MessageModel = Message,
} = {}) {
  async function getUnreadCount(req, res, next) {
    try {
      const unreadCount = await getUnreadCountForUser({
        userId: req.user._id,
        MessageModel,
      })
      return res.status(200).json({
        success: true,
        data: { unreadCount },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function getConversations(req, res, next) {
    try {
      const { page, limit, status } = parseConversationListQuery(req.query)
      const userIdStr = String(req.user._id)

      const filter =
        req.user.role === 'owner'
          ? { ownerId: req.user._id }
          : { renterId: req.user._id }
      if (status) filter.status = status

      const enquiries = await EnquiryModel.find(filter)
        .sort({ updatedAt: -1, createdAt: -1 })
        .populate(
          'listingId',
          'title category rent deposit location images availabilityStatus moderationStatus',
        )
        .populate('renterId', 'fullName city avatarUrl')
        .populate('ownerId', 'fullName city avatarUrl')

      const totalUnread = await getUnreadCountForUser({
        userId: req.user._id,
        MessageModel,
      })

      const enriched = await Promise.all(
        enquiries.map(async (enquiry) => {
          const serialized = serializeEnquiry(enquiry)
          const [lastMsgDoc, unreadCount] = await Promise.all([
            MessageModel.findOne({ enquiryId: enquiry._id }).sort({ createdAt: -1 }),
            MessageModel.countDocuments({
              enquiryId: enquiry._id,
              recipientId: req.user._id,
              readAt: null,
            }),
          ])

          const lastMessage = lastMsgDoc ? serializeMessage(lastMsgDoc) : null
          const isRenter = extractParticipantId(enquiry.renterId) === userIdStr
          const counterpart = isRenter
            ? {
                ...(serialized.owner || { id: serialized.ownerId, fullName: 'Property Owner', city: '', avatarUrl: '' }),
                roleLabel: 'Owner',
              }
            : {
                ...(serialized.renter || { id: serialized.renterId, fullName: 'Renter', city: '', avatarUrl: '' }),
                roleLabel: 'Renter',
              }

          const activityDate = lastMessage?.createdAt || serialized.updatedAt || serialized.createdAt

          return {
            enquiryId: serialized.id,
            status: serialized.status,
            initialMessage: serialized.message,
            preferredMoveIn: serialized.preferredMoveIn,
            ownerResponse: serialized.ownerResponse,
            listing: serialized.listing,
            counterpart,
            lastMessage,
            unreadCount,
            activityAt: activityDate,
            createdAt: serialized.createdAt,
          }
        }),
      )

      enriched.sort((a, b) => new Date(b.activityAt).getTime() - new Date(a.activityAt).getTime())

      const total = enriched.length
      const start = (page - 1) * limit
      const items = enriched.slice(start, start + limit)

      return res.status(200).json({
        success: true,
        data: {
          items,
          totalUnread,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit)),
          },
        },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function getMessages(req, res, next) {
    try {
      const { page, limit } = parseMessageHistoryQuery(req.query)
      const enquiry = await assertEnquiryAccess(
        req.params.enquiryId,
        req.user._id,
        EnquiryModel,
        { populate: true },
      )

      const skip = (page - 1) * limit
      // Fetch newest-first page so page 1 always returns the most recent messages,
      // then reverse into chronological order for chat rendering.
      const [docs, total] = await Promise.all([
        MessageModel.find({ enquiryId: enquiry._id })
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('senderId', 'fullName city avatarUrl'),
        MessageModel.countDocuments({ enquiryId: enquiry._id }),
      ])

      const messages = docs.reverse().map((doc) => serializeMessage(doc))

      return res.status(200).json({
        success: true,
        data: {
          enquiry: serializeEnquiry(enquiry),
          messages,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.max(1, Math.ceil(total / limit)),
            hasMore: skip + docs.length < total,
          },
        },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function sendMessage(req, res, next) {
    try {
      const result = await persistMessage({
        enquiryId: req.params.enquiryId,
        user: req.user,
        rawBody: req.body,
        EnquiryModel,
        MessageModel,
      })

      emitMessageEvents(req.app.get('io'), result)

      return res.status(result.duplicate ? 200 : 201).json({
        success: true,
        message: result.duplicate ? 'Duplicate message ignored.' : 'Message sent.',
        data: {
          message: result.message,
          duplicate: result.duplicate,
          enquiryStatus: result.enquiryStatus,
          statusChanged: Boolean(result.statusChanged),
        },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function markRead(req, res, next) {
    try {
      const result = await markEnquiryMessagesRead({
        enquiryId: req.params.enquiryId,
        userId: req.user._id,
        EnquiryModel,
        MessageModel,
      })

      emitReadEvent(req.app.get('io'), result)

      return res.status(200).json({
        success: true,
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
      return next(error)
    }
  }

  return {
    getUnreadCount,
    getConversations,
    getMessages,
    sendMessage,
    markRead,
  }
}

const defaultController = createMessageController()

export const getUnreadCount = defaultController.getUnreadCount
export const getConversations = defaultController.getConversations
export const getMessages = defaultController.getMessages
export const sendMessage = defaultController.sendMessage
export const markRead = defaultController.markRead
