import mongoose from 'mongoose'
import { serializeListing } from './Listing.js'

const favoriteSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required.'],
      index: true,
    },
    listingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Listing',
      required: [true, 'Listing reference is required.'],
      index: true,
    },
  },
  {
    timestamps: true,
  },
)

// Prevent duplicate favourites per user/listing and support fast inbox-style listing.
favoriteSchema.index({ userId: 1, listingId: 1 }, { unique: true })
favoriteSchema.index({ userId: 1, createdAt: -1 })

export function serializeFavorite(favorite) {
  if (!favorite) return null

  const rawListing = favorite.listingId
  const isPopulatedListing =
    rawListing &&
    typeof rawListing === 'object' &&
    !Array.isArray(rawListing) &&
    'title' in rawListing

  let listing = null
  let listingId = ''
  let unavailableReason = null

  if (!rawListing) {
    // Populated reference resolved to null (listing was permanently deleted).
    listingId = ''
    unavailableReason = 'deleted'
  } else if (isPopulatedListing) {
    listingId = rawListing._id?.toString
      ? rawListing._id.toString()
      : String(rawListing.id || '')
    if (rawListing.moderationStatus === 'active') {
      listing = serializeListing(rawListing)
    } else {
      unavailableReason = 'unavailable'
    }
  } else {
    listingId = rawListing.toString ? rawListing.toString() : String(rawListing)
  }

  return {
    id: favorite._id?.toString ? favorite._id.toString() : String(favorite.id),
    userId: favorite.userId?.toString
      ? favorite.userId.toString()
      : String(favorite.userId),
    listingId,
    isAvailable: Boolean(listing),
    unavailableReason,
    listing,
    createdAt: favorite.createdAt,
  }
}

export const Favorite =
  mongoose.models.Favorite || mongoose.model('Favorite', favoriteSchema)
