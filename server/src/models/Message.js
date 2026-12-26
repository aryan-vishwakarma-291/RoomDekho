import mongoose from 'mongoose'

const messageSchema = new mongoose.Schema(
  {
    enquiryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Enquiry',
      required: [true, 'Enquiry reference is required.'],
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Sender reference is required.'],
    },
    recipientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recipient reference is required.'],
    },
    body: {
      type: String,
      required: [true, 'Message text is required.'],
      trim: true,
      minlength: [1, 'Message cannot be empty.'],
      maxlength: [2000, 'Message must be at most 2000 characters.'],
    },
    clientMessageId: {
      type: String,
      default: '',
      trim: true,
      maxlength: [80, 'clientMessageId must be at most 80 characters.'],
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  },
)

messageSchema.index({ enquiryId: 1, createdAt: 1 })
messageSchema.index({ recipientId: 1, readAt: 1, enquiryId: 1 })
messageSchema.index(
  { enquiryId: 1, senderId: 1, clientMessageId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      clientMessageId: { $type: 'string', $gt: '' },
    },
  },
)

export function serializeMessage(message) {
  if (!message) return null

  const rawSender = message.senderId
  const isPopulatedSender =
    rawSender &&
    typeof rawSender === 'object' &&
    !Array.isArray(rawSender) &&
    'fullName' in rawSender

  const senderId = isPopulatedSender
    ? rawSender._id?.toString
      ? rawSender._id.toString()
      : String(rawSender.id || '')
    : rawSender?.toString
      ? rawSender.toString()
      : String(rawSender || '')

  const result = {
    id: message._id?.toString ? message._id.toString() : String(message.id),
    enquiryId: message.enquiryId?.toString
      ? message.enquiryId.toString()
      : String(message.enquiryId || ''),
    senderId,
    recipientId: message.recipientId?.toString
      ? message.recipientId.toString()
      : String(message.recipientId || ''),
    body: message.body,
    clientMessageId: message.clientMessageId || '',
    readAt: message.readAt || null,
    createdAt: message.createdAt,
  }

  if (isPopulatedSender) {
    result.sender = {
      id: senderId,
      fullName: rawSender.fullName || '',
      city: rawSender.city || '',
      avatarUrl: rawSender.avatarUrl || '',
    }
  }

  return result
}

export const Message =
  mongoose.models.Message || mongoose.model('Message', messageSchema)
