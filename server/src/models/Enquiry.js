import mongoose from 'mongoose'

export const ENQUIRY_STATUSES = ['pending', 'responded', 'closed']
export const ACTIVE_ENQUIRY_STATUSES = ['pending', 'responded']
export const ALLOWED_ENQUIRY_TRANSITIONS = Object.freeze({
  pending: new Set(['pending', 'responded', 'closed']),
  responded: new Set(['responded', 'closed']),
  closed: new Set([]),
})

const enquirySchema = new mongoose.Schema(
  {
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: [true, 'Listing reference is required.'],
      index: true,
    },
    renterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Renter reference is required.'],
      index: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner reference is required.'],
      index: true,
    },
    message: {
      type: String,
      required: [true, 'Enquiry message is required.'],
      trim: true,
      minlength: [10, 'Message must be at least 10 characters.'],
      maxlength: [1000, 'Message must be at most 1000 characters.'],
    },
    preferredMoveIn: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: ENQUIRY_STATUSES,
        message: 'Status must be pending, responded, or closed.',
      },
      default: 'pending',
    },
    ownerResponse: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Owner response must be at most 1000 characters.'],
    },
  },
  {
    timestamps: true,
  },
)

// Prevent duplicate active enquiries (pending/responded) from the same renter on the same listing.
enquirySchema.index(
  { listingId: 1, renterId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: { $in: ACTIVE_ENQUIRY_STATUSES },
    },
  },
)
enquirySchema.index({ ownerId: 1, status: 1, createdAt: -1 })
enquirySchema.index({ renterId: 1, createdAt: -1 })

function serializeParticipant(participant) {
  if (!participant) return { id: '', fullName: '', city: '', avatarUrl: '' }
  if (typeof participant === 'object' && !Array.isArray(participant) && 'fullName' in participant) {
    return {
      id: participant._id?.toString ? participant._id.toString() : String(participant.id || ''),
      fullName: participant.fullName || '',
      city: participant.city || '',
      avatarUrl: participant.avatarUrl || '',
    }
  }
  return {
    id: participant.toString ? participant.toString() : String(participant),
    fullName: '',
    city: '',
    avatarUrl: '',
  }
}

export function serializeEnquiry(enquiry) {
  if (!enquiry) return null

  const rawListing = enquiry.listingId
  const isPopulatedListing =
    rawListing &&
    typeof rawListing === 'object' &&
    !Array.isArray(rawListing) &&
    'title' in rawListing

  let listingId = ''
  let listing = null

  if (isPopulatedListing) {
    listingId = rawListing._id?.toString
      ? rawListing._id.toString()
      : String(rawListing.id || '')
    const isActive = rawListing.moderationStatus === 'active'
    listing = {
      id: listingId,
      title: rawListing.title,
      category: rawListing.category,
      rent: rawListing.rent,
      deposit: rawListing.deposit,
      location: {
        city: rawListing.location?.city || '',
        locality: rawListing.location?.locality || '',
      },
      images: Array.isArray(rawListing.images) ? rawListing.images : [],
      availabilityStatus: rawListing.availabilityStatus,
      moderationStatus: rawListing.moderationStatus,
      isAvailable: isActive,
    }
  } else if (rawListing) {
    listingId = rawListing.toString ? rawListing.toString() : String(rawListing)
  }

  const renterSummary = serializeParticipant(enquiry.renterId)
  const ownerSummary = serializeParticipant(enquiry.ownerId)

  return {
    id: enquiry._id?.toString ? enquiry._id.toString() : String(enquiry.id),
    listingId,
    renterId: renterSummary.id,
    ownerId: ownerSummary.id,
    message: enquiry.message,
    preferredMoveIn: enquiry.preferredMoveIn || null,
    status: enquiry.status,
    ownerResponse: enquiry.ownerResponse || '',
    listing,
    ...(renterSummary.fullName ? { renter: renterSummary } : {}),
    ...(ownerSummary.fullName ? { owner: ownerSummary } : {}),
    createdAt: enquiry.createdAt,
    updatedAt: enquiry.updatedAt,
  }
}

export const Enquiry =
  mongoose.models.Enquiry || mongoose.model('Enquiry', enquirySchema)
