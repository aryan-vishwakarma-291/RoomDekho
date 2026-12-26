import { Favorite, serializeFavorite } from '../models/Favorite.js'
import { Listing } from '../models/Listing.js'
import { validateObjectId } from '../utils/listingValidation.js'

function createHttpError(statusCode, code, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  error.code = code
  return error
}

function parsePaginationQuery(query = {}) {
  const page = query.page !== undefined ? Number(query.page) : 1
  if (!Number.isInteger(page) || page < 1) {
    throw createHttpError(400, 'VALIDATION_ERROR', 'page must be a positive integer.')
  }

  const limit = query.limit !== undefined ? Number(query.limit) : 12
  if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
    throw createHttpError(
      400,
      'VALIDATION_ERROR',
      'limit must be an integer between 1 and 50.',
    )
  }

  return { page, limit }
}

export function createFavoriteController({
  FavoriteModel = Favorite,
  ListingModel = Listing,
} = {}) {
  async function getFavoriteIds(req, res, next) {
    try {
      const docs = await FavoriteModel.find({ userId: req.user._id })
        .select('listingId')
        .sort({ createdAt: -1 })

      const listingIds = docs
        .map((doc) => doc.listingId?.toString?.() || '')
        .filter(Boolean)

      return res.status(200).json({
        success: true,
        data: { listingIds },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function getFavorites(req, res, next) {
    try {
      const { page, limit } = parsePaginationQuery(req.query)
      const skip = (page - 1) * limit
      const filter = { userId: req.user._id }

      const [rawDocs, total] = await Promise.all([
        FavoriteModel.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate({
            path: 'listingId',
            populate: {
              path: 'ownerId',
              select: 'fullName city avatarUrl',
            },
          }),
        FavoriteModel.countDocuments(filter),
      ])

      // Preserve the original listingId string when populate() returns null for deleted listings.
      const unpopulatedIds = await FavoriteModel.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('_id listingId')

      const rawIdByFavId = new Map(
        unpopulatedIds.map((doc) => [
          doc._id?.toString ? doc._id.toString() : String(doc.id),
          doc.listingId?.toString ? doc.listingId.toString() : String(doc.listingId || ''),
        ]),
      )

      const items = rawDocs.map((doc) => {
        const serialized = serializeFavorite(doc)
        if (!serialized.listingId && rawIdByFavId.has(serialized.id)) {
          serialized.listingId = rawIdByFavId.get(serialized.id)
        }
        return serialized
      })

      return res.status(200).json({
        success: true,
        data: {
          items,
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

  async function addFavorite(req, res, next) {
    try {
      const listingId = validateObjectId(req.params.listingId, 'Listing ID')

      const listing = await ListingModel.findOne({
        _id: listingId,
        moderationStatus: 'active',
      }).populate('ownerId', 'fullName city avatarUrl')

      if (!listing) {
        return next(
          createHttpError(
            404,
            'LISTING_NOT_FOUND',
            'Listing not found or no longer available.',
          ),
        )
      }

      const existing = await FavoriteModel.findOne({
        userId: req.user._id,
        listingId: listing._id,
      })

      if (existing) {
        return next(
          createHttpError(
            409,
            'ALREADY_FAVORITED',
            'This listing is already saved in your favourites.',
          ),
        )
      }

      let created
      try {
        created = await FavoriteModel.create({
          userId: req.user._id,
          listingId: listing._id,
        })
      } catch (error) {
        if (error?.code === 11000) {
          return next(
            createHttpError(
              409,
              'ALREADY_FAVORITED',
              'This listing is already saved in your favourites.',
            ),
          )
        }
        throw error
      }

      const hydrated = {
        _id: created._id,
        userId: created.userId,
        listingId: listing,
        createdAt: created.createdAt,
      }

      return res.status(201).json({
        success: true,
        message: 'Listing saved to favourites.',
        data: { favorite: serializeFavorite(hydrated) },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function removeFavorite(req, res, next) {
    try {
      const listingId = validateObjectId(req.params.listingId, 'Listing ID')

      // Intentionally do not require the referenced listing to still exist so renters
      // can always remove deleted or hidden listings from their saved list.
      const removed = await FavoriteModel.findOneAndDelete({
        userId: req.user._id,
        listingId,
      })

      if (!removed) {
        return next(
          createHttpError(
            404,
            'FAVORITE_NOT_FOUND',
            'Listing is not in your favourites.',
          ),
        )
      }

      return res.status(200).json({
        success: true,
        message: 'Listing removed from favourites.',
        data: { listingId },
      })
    } catch (error) {
      return next(error)
    }
  }

  return {
    getFavoriteIds,
    getFavorites,
    addFavorite,
    removeFavorite,
  }
}

const defaultController = createFavoriteController()

export const getFavoriteIds = defaultController.getFavoriteIds
export const getFavorites = defaultController.getFavorites
export const addFavorite = defaultController.addFavorite
export const removeFavorite = defaultController.removeFavorite
