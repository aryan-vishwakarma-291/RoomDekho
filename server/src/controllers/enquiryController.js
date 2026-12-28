import {
  ACTIVE_ENQUIRY_STATUSES,
  ALLOWED_ENQUIRY_TRANSITIONS,
  Enquiry,
  serializeEnquiry,
} from '../models/Enquiry.js'
import { Listing } from '../models/Listing.js'
import { emitEnquiryStatusUpdated } from '../services/messageService.js'
import {
  parseEnquiryListQuery,
  validateCreateEnquiryBody,
  validateUpdateEnquiryStatusBody,
} from '../utils/enquiryValidation.js'
import { validateObjectId } from '../utils/listingValidation.js'

function createHttpError(statusCode, code, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  error.code = code
  return error
}

function hydrateMissingListingIds(serializedItems, rawIds) {
  const byId = new Map(
    rawIds.map((doc) => [
      doc._id?.toString ? doc._id.toString() : String(doc.id),
      doc.listingId?.toString ? doc.listingId.toString() : String(doc.listingId || ''),
    ]),
  )
  return serializedItems.map((item) => {
    if (!item.listingId && byId.has(item.id)) {
      return { ...item, listingId: byId.get(item.id) }
    }
    return item
  })
}

export function createEnquiryController({
  EnquiryModel = Enquiry,
  ListingModel = Listing,
} = {}) {
  async function createEnquiry(req, res, next) {
    try {
      const { listingId, message, preferredMoveIn } = validateCreateEnquiryBody(req.body)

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

      const ownerObjectId = listing.ownerId?._id || listing.ownerId
      if (String(ownerObjectId) === String(req.user._id)) {
        return next(
          createHttpError(
            400,
            'CANNOT_ENQUIRE_OWN_LISTING',
            'You cannot send an enquiry for your own listing.',
          ),
        )
      }

      const existingActive = await EnquiryModel.findOne({
        listingId: listing._id,
        renterId: req.user._id,
        status: { $in: ACTIVE_ENQUIRY_STATUSES },
      })

      if (existingActive) {
        return next(
          createHttpError(
            409,
            'ACTIVE_ENQUIRY_EXISTS',
            'You already have an active enquiry for this listing. Check My Enquiries to track the owner response.',
          ),
        )
      }

      let created
      try {
        // NOTE: Creating an enquiry NEVER changes Listing.availabilityStatus.
        created = await EnquiryModel.create({
          listingId: listing._id,
          renterId: req.user._id,
          ownerId: ownerObjectId,
          message,
          preferredMoveIn,
          status: 'pending',
          ownerResponse: '',
        })
      } catch (error) {
        if (error?.code === 11000) {
          return next(
            createHttpError(
              409,
              'ACTIVE_ENQUIRY_EXISTS',
              'You already have an active enquiry for this listing.',
            ),
          )
        }
        throw error
      }

      const hydrated = {
        _id: created._id,
        listingId: listing,
        renterId: {
          _id: req.user._id,
          fullName: req.user.fullName,
          city: req.user.city || '',
          avatarUrl: req.user.avatarUrl || '',
        },
        ownerId: listing.ownerId,
        message: created.message,
        preferredMoveIn: created.preferredMoveIn,
        status: created.status,
        ownerResponse: created.ownerResponse,
        createdAt: created.createdAt,
        updatedAt: created.updatedAt,
      }

      return res.status(201).json({
        success: true,
        message: 'Enquiry sent successfully.',
        data: { enquiry: serializeEnquiry(hydrated) },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function getSentEnquiries(req, res, next) {
    try {
      const { page, limit, status } = parseEnquiryListQuery(req.query)
      const skip = (page - 1) * limit
      const filter = { renterId: req.user._id }
      if (status) filter.status = status

      const [docs, total, rawIds] = await Promise.all([
        EnquiryModel.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('listingId', 'title category rent deposit location images availabilityStatus moderationStatus')
          .populate('ownerId', 'fullName city avatarUrl'),
        EnquiryModel.countDocuments(filter),
        EnquiryModel.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .select('_id listingId'),
      ])

      const items = hydrateMissingListingIds(
        docs.map((doc) => serializeEnquiry(doc)),
        rawIds,
      )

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

  async function getReceivedEnquiries(req, res, next) {
    try {
      const { page, limit, status } = parseEnquiryListQuery(req.query)
      const skip = (page - 1) * limit
      const baseFilter = { ownerId: req.user._id }
      const filter = status ? { ...baseFilter, status } : baseFilter

      const [docs, total, rawIds, pendingCount, respondedCount, closedCount] =
        await Promise.all([
          EnquiryModel.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .populate('listingId', 'title category rent deposit location images availabilityStatus moderationStatus')
            .populate('renterId', 'fullName city avatarUrl'),
          EnquiryModel.countDocuments(filter),
          EnquiryModel.find(filter)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .select('_id listingId'),
          EnquiryModel.countDocuments({ ...baseFilter, status: 'pending' }),
          EnquiryModel.countDocuments({ ...baseFilter, status: 'responded' }),
          EnquiryModel.countDocuments({ ...baseFilter, status: 'closed' }),
        ])

      const items = hydrateMissingListingIds(
        docs.map((doc) => serializeEnquiry(doc)),
        rawIds,
      )

      return res.status(200).json({
        success: true,
        data: {
          items,
          counts: {
            total: pendingCount + respondedCount + closedCount,
            pending: pendingCount,
            responded: respondedCount,
            closed: closedCount,
          },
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

  async function updateEnquiryStatus(req, res, next) {
    try {
      const id = validateObjectId(req.params.id, 'Enquiry ID')
      const updates = validateUpdateEnquiryStatusBody(req.body)

      const existing = await EnquiryModel.findById(id)
      if (!existing) {
        return next(createHttpError(404, 'ENQUIRY_NOT_FOUND', 'Enquiry not found.'))
      }

      const ownerIdStr = existing.ownerId?._id
        ? existing.ownerId._id.toString()
        : String(existing.ownerId)
      if (ownerIdStr !== String(req.user._id)) {
        return next(
          createHttpError(
            403,
            'FORBIDDEN',
            'You can only manage enquiries for your own listings.',
          ),
        )
      }

      const previousStatus = existing.status
      if (previousStatus === 'closed') {
        return next(
          createHttpError(
            409,
            'ENQUIRY_CLOSED',
            'Closed enquiries cannot be reopened or edited.',
          ),
        )
      }

      const allowedNext = ALLOWED_ENQUIRY_TRANSITIONS[previousStatus]
      if (!allowedNext || !allowedNext.has(updates.status)) {
        return next(
          createHttpError(
            409,
            'INVALID_STATUS_TRANSITION',
            previousStatus === 'responded' && updates.status === 'pending'
              ? 'Responded enquiries cannot be moved back to pending.'
              : `Cannot transition enquiry status from ${previousStatus} to ${updates.status}.`,
          ),
        )
      }

      // NOTE: Updating enquiry status NEVER changes Listing.availabilityStatus.
      let updated
      try {
        updated = await EnquiryModel.findOneAndUpdate(
          { _id: id, status: previousStatus },
          { $set: updates },
          { new: true, runValidators: true },
        )
          .populate('listingId', 'title category rent deposit location images availabilityStatus moderationStatus')
          .populate('renterId', 'fullName city avatarUrl')
      } catch (error) {
        if (error?.code === 11000) {
          return next(
            createHttpError(
              409,
              'ACTIVE_ENQUIRY_EXISTS',
              'An active enquiry already exists for this renter and listing.',
            ),
          )
        }
        throw error
      }

      if (!updated) {
        const latest = await EnquiryModel.findById(id)
        if (latest?.status === 'closed') {
          return next(
            createHttpError(
              409,
              'ENQUIRY_CLOSED',
              'Closed enquiries cannot be reopened or edited.',
            ),
          )
        }
        return next(
          createHttpError(
            409,
            'STATUS_CONFLICT',
            'Enquiry status was updated concurrently. Please refresh and try again.',
          ),
        )
      }

      const serialized = serializeEnquiry(updated)
      emitEnquiryStatusUpdated(req.app?.get?.('io'), {
        enquiryId: serialized.id,
        status: serialized.status,
        previousStatus,
        ownerResponse: serialized.ownerResponse,
        renterId: serialized.renterId,
        ownerId: serialized.ownerId,
        updatedAt: serialized.updatedAt,
        source: 'manual',
      })

      return res.status(200).json({
        success: true,
        message: 'Enquiry status updated.',
        data: { enquiry: serialized },
      })
    } catch (error) {
      return next(error)
    }
  }

  return {
    createEnquiry,
    getSentEnquiries,
    getReceivedEnquiries,
    updateEnquiryStatus,
  }
}

const defaultController = createEnquiryController()

export const createEnquiry = defaultController.createEnquiry
export const getSentEnquiries = defaultController.getSentEnquiries
export const getReceivedEnquiries = defaultController.getReceivedEnquiries
export const updateEnquiryStatus = defaultController.updateEnquiryStatus
