import { Listing, serializeListing } from '../models/Listing.js'
import {
  hasValidImageSignature,
  MAX_IMAGES_PER_LISTING,
} from '../middleware/upload.js'
import { cloudinaryService } from '../services/cloudinaryService.js'
import {
  parseListQuery,
  validateAvailabilityBody,
  validateCreateListingBody,
  validateObjectId,
  validateUpdateListingBody,
} from '../utils/listingValidation.js'

function createHttpError(statusCode, code, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  error.code = code
  return error
}

function isOwnerMatch(listing, userId) {
  if (!listing?.ownerId || !userId) return false
  const listingOwnerId = listing.ownerId._id
    ? listing.ownerId._id.toString()
    : listing.ownerId.toString()
  return listingOwnerId === userId.toString()
}

export function createListingController({
  ListingModel = Listing,
  mediaService = cloudinaryService,
} = {}) {
  async function requireListingOwner(req, _res, next) {
    try {
      const id = validateObjectId(req.params.id)
      const existing = await ListingModel.findById(id)
      if (!existing) {
        return next(createHttpError(404, 'LISTING_NOT_FOUND', 'Listing not found.'))
      }

      if (!isOwnerMatch(existing, req.user._id)) {
        return next(
          createHttpError(
            403,
            'FORBIDDEN',
            'You can only manage images for your own listings.',
          ),
        )
      }

      req.targetListing = existing
      return next()
    } catch (error) {
      return next(error)
    }
  }
  async function getListings(req, res, next) {
    try {
      const { filter, sort, page, limit } = parseListQuery(req.query)
      const skip = (page - 1) * limit

      const [items, total] = await Promise.all([
        ListingModel.find(filter)
          .sort(sort)
          .skip(skip)
          .limit(limit)
          .populate('ownerId', 'fullName city avatarUrl'),
        ListingModel.countDocuments(filter),
      ])

      return res.status(200).json({
        success: true,
        data: {
          items: items.map((item) => serializeListing(item)),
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

  async function getMyListings(req, res, next) {
    try {
      const items = await ListingModel.find({ ownerId: req.user._id }).sort({
        createdAt: -1,
      })

      return res.status(200).json({
        success: true,
        data: {
          items: items.map((item) => serializeListing(item, { includeModeration: true })),
        },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function getListingById(req, res, next) {
    try {
      const id = validateObjectId(req.params.id)
      const listing = await ListingModel.findOne({
        _id: id,
        moderationStatus: 'active',
      }).populate('ownerId', 'fullName city avatarUrl')

      if (!listing) {
        return next(createHttpError(404, 'LISTING_NOT_FOUND', 'Listing not found.'))
      }

      return res.status(200).json({
        success: true,
        data: { listing: serializeListing(listing) },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function createListing(req, res, next) {
    try {
      const payload = validateCreateListingBody(req.body)

      const created = await ListingModel.create({
        ...payload,
        ownerId: req.user._id,
        images: [],
        moderationStatus: 'active',
      })

      return res.status(201).json({
        success: true,
        message: 'Listing created successfully.',
        data: { listing: serializeListing(created) },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function updateListing(req, res, next) {
    try {
      const id = validateObjectId(req.params.id)
      const { setUpdates, unsetUpdates } = validateUpdateListingBody(req.body)

      const existing = await ListingModel.findById(id)
      if (!existing) {
        return next(createHttpError(404, 'LISTING_NOT_FOUND', 'Listing not found.'))
      }

      if (!isOwnerMatch(existing, req.user._id)) {
        return next(
          createHttpError(
            403,
            'FORBIDDEN',
            'You can only modify your own listings.',
          ),
        )
      }

      const updateDoc = {}
      if (Object.keys(setUpdates).length > 0) updateDoc.$set = setUpdates
      if (Object.keys(unsetUpdates).length > 0) updateDoc.$unset = unsetUpdates

      const updated = await ListingModel.findByIdAndUpdate(id, updateDoc, {
        new: true,
        runValidators: true,
      })

      return res.status(200).json({
        success: true,
        message: 'Listing updated successfully.',
        data: { listing: serializeListing(updated) },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function updateListingAvailability(req, res, next) {
    try {
      const id = validateObjectId(req.params.id)
      const availabilityStatus = validateAvailabilityBody(req.body)

      const existing = await ListingModel.findById(id)
      if (!existing) {
        return next(createHttpError(404, 'LISTING_NOT_FOUND', 'Listing not found.'))
      }

      if (!isOwnerMatch(existing, req.user._id)) {
        return next(
          createHttpError(
            403,
            'FORBIDDEN',
            'You can only update availability for your own listings.',
          ),
        )
      }

      const updated = await ListingModel.findByIdAndUpdate(
        id,
        { $set: { availabilityStatus } },
        { new: true, runValidators: true },
      )

      return res.status(200).json({
        success: true,
        message: 'Listing availability updated.',
        data: { listing: serializeListing(updated) },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function deleteListing(req, res, next) {
    try {
      const id = validateObjectId(req.params.id)

      const existing = await ListingModel.findById(id)
      if (!existing) {
        return next(createHttpError(404, 'LISTING_NOT_FOUND', 'Listing not found.'))
      }

      if (!isOwnerMatch(existing, req.user._id)) {
        return next(
          createHttpError(
            403,
            'FORBIDDEN',
            'You can only delete your own listings.',
          ),
        )
      }

      await ListingModel.findByIdAndDelete(id)

      const publicIds = Array.isArray(existing.images)
        ? existing.images.map((image) => image?.publicId).filter(Boolean)
        : []

      let imageCleanup = { deleted: 0, failed: 0 }
      if (publicIds.length > 0) {
        try {
          imageCleanup = await mediaService.deleteImages(publicIds)
        } catch (cleanupError) {
          console.error('[cloudinary] Listing delete cleanup failed:', cleanupError.message)
          imageCleanup = { deleted: 0, failed: publicIds.length }
        }
      }

      return res.status(200).json({
        success: true,
        message: 'Listing deleted successfully.',
        data: { id: existing._id.toString(), imageCleanup },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function uploadListingImages(req, res, next) {
    const uploaded = []
    try {
      const existing = req.targetListing || (await ListingModel.findById(validateObjectId(req.params.id)))
      if (!existing) {
        return next(createHttpError(404, 'LISTING_NOT_FOUND', 'Listing not found.'))
      }

      if (!isOwnerMatch(existing, req.user._id)) {
        return next(
          createHttpError(
            403,
            'FORBIDDEN',
            'You can only upload images for your own listings.',
          ),
        )
      }

      const files = Array.isArray(req.files) ? req.files : []
      if (files.length === 0) {
        return next(
          createHttpError(
            400,
            'VALIDATION_ERROR',
            'Please attach at least one image in the "images" field.',
          ),
        )
      }

      const currentCount = Array.isArray(existing.images) ? existing.images.length : 0
      if (currentCount + files.length > MAX_IMAGES_PER_LISTING) {
        return next(
          createHttpError(
            400,
            'TOO_MANY_IMAGES',
            `A listing can have at most ${MAX_IMAGES_PER_LISTING} images (${currentCount} already uploaded).`,
          ),
        )
      }

      for (const file of files) {
        if (!hasValidImageSignature(file.buffer, file.mimetype)) {
          return next(
            createHttpError(
              400,
              'INVALID_FILE_TYPE',
              'One or more files are not valid JPEG, PNG, or WebP images.',
            ),
          )
        }
      }

      const folder = `roomdekho/listings/${existing._id.toString()}`
      for (const file of files) {
        const result = await mediaService.uploadImageBuffer(file.buffer, { folder })
        uploaded.push({ url: result.url, publicId: result.publicId })
      }

      const updated = await ListingModel.findByIdAndUpdate(
        existing._id,
        { $push: { images: { $each: uploaded } } },
        { new: true, runValidators: true },
      )

      if (!updated) {
        await mediaService.deleteImages(uploaded.map((img) => img.publicId))
        return next(createHttpError(404, 'LISTING_NOT_FOUND', 'Listing not found.'))
      }

      return res.status(200).json({
        success: true,
        message: `Uploaded ${uploaded.length} image${uploaded.length === 1 ? '' : 's'} successfully.`,
        data: {
          listing: serializeListing(updated),
          uploadedCount: uploaded.length,
        },
      })
    } catch (error) {
      if (uploaded.length > 0) {
        try {
          await mediaService.deleteImages(uploaded.map((img) => img.publicId))
        } catch (cleanupError) {
          console.error('[cloudinary] Rollback cleanup failed:', cleanupError.message)
        }
      }
      return next(error)
    }
  }

  async function deleteListingImage(req, res, next) {
    try {
      const id = validateObjectId(req.params.id)
      const rawPublicId = req.body?.publicId

      if (typeof rawPublicId !== 'string' || !rawPublicId.trim()) {
        return next(
          createHttpError(
            400,
            'VALIDATION_ERROR',
            'A valid Cloudinary publicId string is required.',
          ),
        )
      }

      const publicId = rawPublicId.trim()
      if (/^https?:\/\//i.test(publicId)) {
        return next(
          createHttpError(
            400,
            'VALIDATION_ERROR',
            'Provide the Cloudinary publicId, not an image URL.',
          ),
        )
      }

      const existing = await ListingModel.findById(id)
      if (!existing) {
        return next(createHttpError(404, 'LISTING_NOT_FOUND', 'Listing not found.'))
      }

      if (!isOwnerMatch(existing, req.user._id)) {
        return next(
          createHttpError(
            403,
            'FORBIDDEN',
            'You can only remove images from your own listings.',
          ),
        )
      }

      const hasImage = Array.isArray(existing.images)
        ? existing.images.some((img) => img.publicId === publicId)
        : false

      if (!hasImage) {
        return next(
          createHttpError(
            404,
            'IMAGE_NOT_FOUND',
            'Image not found on this listing.',
          ),
        )
      }

      await mediaService.deleteImage(publicId)

      const updated = await ListingModel.findByIdAndUpdate(
        id,
        { $pull: { images: { publicId } } },
        { new: true, runValidators: true },
      )

      return res.status(200).json({
        success: true,
        message: 'Image removed successfully.',
        data: { listing: serializeListing(updated) },
      })
    } catch (error) {
      return next(error)
    }
  }

  return {
    requireListingOwner,
    getListings,
    getMyListings,
    getListingById,
    createListing,
    updateListing,
    updateListingAvailability,
    deleteListing,
    uploadListingImages,
    deleteListingImage,
  }
}

const defaultController = createListingController()

export const requireListingOwner = defaultController.requireListingOwner
export const getListings = defaultController.getListings
export const getMyListings = defaultController.getMyListings
export const getListingById = defaultController.getListingById
export const createListing = defaultController.createListing
export const updateListing = defaultController.updateListing
export const updateListingAvailability = defaultController.updateListingAvailability
export const deleteListing = defaultController.deleteListing
export const uploadListingImages = defaultController.uploadListingImages
export const deleteListingImage = defaultController.deleteListingImage
