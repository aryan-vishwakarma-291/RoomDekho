import mongoose from 'mongoose'

export const LISTING_CATEGORIES = ['room', 'pg', 'flat', 'apartment']
export const AVAILABILITY_STATUSES = ['available', 'occupied', 'paused']
export const MODERATION_STATUSES = ['active', 'hidden', 'removed']

const imageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, required: true, trim: true },
  },
  { _id: false },
)

const coordinatesSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['Point'],
      required: true,
    },
    coordinates: {
      type: [Number], // [longitude, latitude]
      required: true,
      validate: {
        validator(value) {
          if (!Array.isArray(value) || value.length !== 2) return false
          const [lng, lat] = value
          return (
            Number.isFinite(lng) &&
            Number.isFinite(lat) &&
            lng >= -180 &&
            lng <= 180 &&
            lat >= -90 &&
            lat <= 90
          )
        },
        message: 'Coordinates must be [longitude, latitude] within valid bounds.',
      },
    },
  },
  { _id: false },
)

const listingSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Owner reference is required.'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Listing title is required.'],
      trim: true,
      minlength: [5, 'Title must be at least 5 characters.'],
      maxlength: [120, 'Title must be at most 120 characters.'],
    },
    description: {
      type: String,
      required: [true, 'Listing description is required.'],
      trim: true,
      minlength: [20, 'Description must be at least 20 characters.'],
      maxlength: [3000, 'Description must be at most 3000 characters.'],
    },
    category: {
      type: String,
      required: [true, 'Property category is required.'],
      enum: {
        values: LISTING_CATEGORIES,
        message: 'Category must be room, pg, flat, or apartment.',
      },
    },
    rent: {
      type: Number,
      required: [true, 'Monthly rent is required.'],
      min: [0, 'Rent cannot be negative.'],
    },
    deposit: {
      type: Number,
      required: [true, 'Security deposit is required.'],
      min: [0, 'Deposit cannot be negative.'],
    },
    location: {
      city: {
        type: String,
        required: [true, 'City is required.'],
        trim: true,
        minlength: [2, 'City must be at least 2 characters.'],
        maxlength: [60, 'City must be at most 60 characters.'],
      },
      locality: {
        type: String,
        required: [true, 'Locality is required.'],
        trim: true,
        minlength: [2, 'Locality must be at least 2 characters.'],
        maxlength: [100, 'Locality must be at most 100 characters.'],
      },
      address: {
        type: String,
        default: '',
        trim: true,
        maxlength: [250, 'Address must be at most 250 characters.'],
      },
      coordinates: {
        type: coordinatesSchema,
        default: undefined,
      },
    },
    facilities: {
      type: [String],
      default: [],
    },
    // Cloudinary image upload pipeline arrives in the next step; default empty array for now.
    images: {
      type: [imageSchema],
      default: [],
    },
    availabilityStatus: {
      type: String,
      required: true,
      enum: {
        values: AVAILABILITY_STATUSES,
        message: 'Availability status must be available, occupied, or paused.',
      },
      default: 'available',
    },
    moderationStatus: {
      type: String,
      required: true,
      enum: {
        values: MODERATION_STATUSES,
        message: 'Moderation status must be active, hidden, or removed.',
      },
      default: 'active',
    },
    moderationNote: {
      type: String,
      default: '',
      trim: true,
      maxlength: [500, 'Moderation note must be at most 500 characters.'],
    },
  },
  {
    timestamps: true,
  },
)

listingSchema.index({ ownerId: 1, createdAt: -1 })
listingSchema.index({
  moderationStatus: 1,
  availabilityStatus: 1,
  'location.city': 1,
  category: 1,
  rent: 1,
})
listingSchema.index({ createdAt: -1 })
listingSchema.index({
  title: 'text',
  description: 'text',
  'location.city': 'text',
  'location.locality': 'text',
})
listingSchema.index({ 'location.coordinates': '2dsphere' }, { sparse: true })

export function serializeListing(listing, { includeModeration = false } = {}) {
  if (!listing) return null

  const owner = listing.ownerId
  const isPopulatedOwner =
    owner && typeof owner === 'object' && !Array.isArray(owner) && 'fullName' in owner

  const result = {
    id: listing._id?.toString ? listing._id.toString() : String(listing.id),
    ownerId: isPopulatedOwner
      ? owner._id?.toString
        ? owner._id.toString()
        : String(owner.id)
      : owner?.toString
        ? owner.toString()
        : String(owner),
    title: listing.title,
    description: listing.description,
    category: listing.category,
    rent: listing.rent,
    deposit: listing.deposit,
    location: {
      city: listing.location?.city || '',
      locality: listing.location?.locality || '',
      address: listing.location?.address || '',
      ...(listing.location?.coordinates
        ? { coordinates: listing.location.coordinates }
        : {}),
    },
    facilities: Array.isArray(listing.facilities) ? listing.facilities : [],
    images: Array.isArray(listing.images) ? listing.images : [],
    availabilityStatus: listing.availabilityStatus,
    moderationStatus: listing.moderationStatus,
    createdAt: listing.createdAt,
    updatedAt: listing.updatedAt,
  }

  if (isPopulatedOwner) {
    result.owner = {
      id: result.ownerId,
      fullName: owner.fullName,
      city: owner.city || '',
      avatarUrl: owner.avatarUrl || '',
    }
  }

  if (includeModeration && listing.moderationNote) {
    result.moderationNote = listing.moderationNote
  }

  return result
}

export const Listing =
  mongoose.models.Listing || mongoose.model('Listing', listingSchema)
