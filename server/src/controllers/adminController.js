import { Enquiry } from '../models/Enquiry.js'
import { Listing, serializeListing } from '../models/Listing.js'
import { Report, serializeReport } from '../models/Report.js'
import { User } from '../models/User.js'
import { cloudinaryService } from '../services/cloudinaryService.js'
import {
  parseAdminListingsQuery,
  parseAdminReportsQuery,
  parseAdminUsersQuery,
  validateModerationBody,
  validateUpdateReportBody,
  validateUpdateUserStatusBody,
} from '../utils/adminValidation.js'
import { escapeRegex, validateObjectId } from '../utils/listingValidation.js'

function createHttpError(statusCode, code, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  error.code = code
  return error
}

// Explicitly omits firebaseUid and any sensitive/internal credentials.
export function serializeAdminUser(user) {
  if (!user) return null
  return {
    id: user._id?.toString ? user._id.toString() : String(user.id || ''),
    fullName: user.fullName || '',
    email: user.email || '',
    role: user.role,
    status: user.status,
    city: user.city || '',
    avatarUrl: user.avatarUrl || '',
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  }
}

export function createAdminController({
  UserModel = User,
  ListingModel = Listing,
  EnquiryModel = Enquiry,
  ReportModel = Report,
  mediaService = cloudinaryService,
} = {}) {
  async function getStats(_req, res, next) {
    try {
      const [
        totalUsers,
        renterCount,
        ownerCount,
        adminCount,
        suspendedCount,
        totalListings,
        activeListings,
        hiddenListings,
        removedListings,
        availableListings,
        occupiedListings,
        pausedListings,
        totalEnquiries,
        pendingEnquiries,
        respondedEnquiries,
        closedEnquiries,
        totalReports,
        openReports,
        reviewedReports,
        resolvedReports,
        dismissedReports,
      ] = await Promise.all([
        UserModel.countDocuments({}),
        UserModel.countDocuments({ role: 'renter' }),
        UserModel.countDocuments({ role: 'owner' }),
        UserModel.countDocuments({ role: 'admin' }),
        UserModel.countDocuments({ status: 'suspended' }),
        ListingModel.countDocuments({}),
        ListingModel.countDocuments({ moderationStatus: 'active' }),
        ListingModel.countDocuments({ moderationStatus: 'hidden' }),
        ListingModel.countDocuments({ moderationStatus: 'removed' }),
        ListingModel.countDocuments({ availabilityStatus: 'available' }),
        ListingModel.countDocuments({ availabilityStatus: 'occupied' }),
        ListingModel.countDocuments({ availabilityStatus: 'paused' }),
        EnquiryModel.countDocuments({}),
        EnquiryModel.countDocuments({ status: 'pending' }),
        EnquiryModel.countDocuments({ status: 'responded' }),
        EnquiryModel.countDocuments({ status: 'closed' }),
        ReportModel.countDocuments({}),
        ReportModel.countDocuments({ status: 'open' }),
        ReportModel.countDocuments({ status: 'reviewed' }),
        ReportModel.countDocuments({ status: 'resolved' }),
        ReportModel.countDocuments({ status: 'dismissed' }),
      ])

      return res.status(200).json({
        success: true,
        data: {
          users: {
            total: totalUsers,
            renters: renterCount,
            owners: ownerCount,
            admins: adminCount,
            suspended: suspendedCount,
          },
          listings: {
            total: totalListings,
            active: activeListings,
            hidden: hiddenListings,
            removed: removedListings,
            available: availableListings,
            occupied: occupiedListings,
            paused: pausedListings,
          },
          enquiries: {
            total: totalEnquiries,
            pending: pendingEnquiries,
            responded: respondedEnquiries,
            closed: closedEnquiries,
          },
          reports: {
            total: totalReports,
            open: openReports,
            reviewed: reviewedReports,
            resolved: resolvedReports,
            dismissed: dismissedReports,
          },
        },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function getUsers(req, res, next) {
    try {
      const { page, limit, q, role, status } = parseAdminUsersQuery(req.query)
      const skip = (page - 1) * limit
      const filter = {}

      if (role) filter.role = role
      if (status) filter.status = status
      if (q) {
        const regex = new RegExp(escapeRegex(q), 'i')
        filter.$or = [{ fullName: regex }, { email: regex }, { city: regex }]
      }

      const [docs, total] = await Promise.all([
        UserModel.find(filter)
          .select('-firebaseUid')
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        UserModel.countDocuments(filter),
      ])

      return res.status(200).json({
        success: true,
        data: {
          items: docs.map((doc) => serializeAdminUser(doc)),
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

  async function updateUserStatus(req, res, next) {
    try {
      const id = validateObjectId(req.params.id, 'User ID')
      const nextStatus = validateUpdateUserStatusBody(req.body)

      const target = await UserModel.findById(id)
      if (!target) {
        return next(createHttpError(404, 'USER_NOT_FOUND', 'User not found.'))
      }

      if (
        nextStatus === 'suspended' &&
        String(target._id) === String(req.user._id)
      ) {
        return next(
          createHttpError(
            400,
            'CANNOT_SUSPEND_SELF',
            'You cannot suspend your own admin account.',
          ),
        )
      }

      if (nextStatus === 'suspended' && target.role === 'admin') {
        return next(
          createHttpError(
            403,
            'CANNOT_SUSPEND_ADMIN',
            'Admin accounts cannot be suspended through this endpoint.',
          ),
        )
      }

      const updated = await UserModel.findByIdAndUpdate(
        id,
        { $set: { status: nextStatus } },
        { new: true, runValidators: true },
      )

      // Immediately terminate any live Socket.IO sessions when an account is suspended.
      if (nextStatus === 'suspended') {
        const io = req.app.get('io')
        if (io && typeof io.in === 'function') {
          io.in(`user:${String(updated._id)}`).disconnectSockets(true)
        }
      }

      return res.status(200).json({
        success: true,
        message:
          nextStatus === 'suspended'
            ? 'User account suspended.'
            : 'User account reactivated.',
        data: { user: serializeAdminUser(updated) },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function getListings(req, res, next) {
    try {
      const {
        page,
        limit,
        q,
        moderationStatus,
        availabilityStatus,
        category,
        city,
      } = parseAdminListingsQuery(req.query)
      const skip = (page - 1) * limit
      const filter = {}

      if (moderationStatus) filter.moderationStatus = moderationStatus
      if (availabilityStatus) filter.availabilityStatus = availabilityStatus
      if (category) filter.category = category
      if (city) {
        filter['location.city'] = new RegExp(`^${escapeRegex(city)}$`, 'i')
      }
      if (q) {
        const regex = new RegExp(escapeRegex(q), 'i')
        filter.$or = [
          { title: regex },
          { 'location.city': regex },
          { 'location.locality': regex },
        ]
      }

      const [docs, total] = await Promise.all([
        ListingModel.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('ownerId', 'fullName city avatarUrl'),
        ListingModel.countDocuments(filter),
      ])

      return res.status(200).json({
        success: true,
        data: {
          items: docs.map((doc) =>
            serializeListing(doc, { includeModeration: true }),
          ),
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

  async function updateListingModeration(req, res, next) {
    try {
      const id = validateObjectId(req.params.id, 'Listing ID')
      const updates = validateModerationBody(req.body)

      const existing = await ListingModel.findById(id)
      if (!existing) {
        return next(
          createHttpError(404, 'LISTING_NOT_FOUND', 'Listing not found.'),
        )
      }

      const updated = await ListingModel.findByIdAndUpdate(
        id,
        { $set: updates },
        { new: true, runValidators: true },
      ).populate('ownerId', 'fullName city avatarUrl')

      return res.status(200).json({
        success: true,
        message: 'Listing moderation status updated.',
        data: {
          listing: serializeListing(updated, { includeModeration: true }),
        },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function deleteListingPermanently(req, res, next) {
    try {
      const id = validateObjectId(req.params.id, 'Listing ID')

      const existing = await ListingModel.findById(id)
      if (!existing) {
        return next(
          createHttpError(404, 'LISTING_NOT_FOUND', 'Listing not found.'),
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
          console.error(
            '[cloudinary] Admin delete cleanup failed:',
            cleanupError.message,
          )
          imageCleanup = { deleted: 0, failed: publicIds.length }
        }
      }

      return res.status(200).json({
        success: true,
        message: 'Listing permanently deleted.',
        data: { id: existing._id.toString(), imageCleanup },
      })
    } catch (error) {
      return next(error)
    }
  }

  async function getReports(req, res, next) {
    try {
      const { page, limit, status, targetType } = parseAdminReportsQuery(req.query)
      const skip = (page - 1) * limit
      const filter = {}

      if (status) filter.status = status
      if (targetType) filter.targetType = targetType

      const [docs, total] = await Promise.all([
        ReportModel.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate('reporterId', 'fullName role')
          .populate('resolvedBy', 'fullName'),
        ReportModel.countDocuments(filter),
      ])

      const listingIds = docs
        .filter((d) => d.targetType === 'listing' && d.targetId)
        .map((d) => d.targetId)
      const userIds = docs
        .filter((d) => d.targetType === 'user' && d.targetId)
        .map((d) => d.targetId)

      const [targetListings, targetUsers] = await Promise.all([
        listingIds.length > 0
          ? ListingModel.find({ _id: { $in: listingIds } }).select(
              'title category location moderationStatus availabilityStatus',
            )
          : [],
        userIds.length > 0
          ? UserModel.find({ _id: { $in: userIds } }).select(
              'fullName role status city',
            )
          : [],
      ])

      const listingMap = new Map(
        targetListings.map((l) => [
          l._id.toString(),
          {
            id: l._id.toString(),
            title: l.title,
            category: l.category,
            city: l.location?.city || '',
            moderationStatus: l.moderationStatus,
            availabilityStatus: l.availabilityStatus,
          },
        ]),
      )
      const userMap = new Map(
        targetUsers.map((u) => [
          u._id.toString(),
          {
            id: u._id.toString(),
            fullName: u.fullName || '',
            role: u.role,
            status: u.status,
            city: u.city || '',
          },
        ]),
      )

      const items = docs.map((doc) => {
        const serialized = serializeReport(doc)
        const target =
          serialized.targetType === 'listing'
            ? listingMap.get(serialized.targetId) || null
            : userMap.get(serialized.targetId) || null
        return { ...serialized, target }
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

  async function updateReport(req, res, next) {
    try {
      const id = validateObjectId(req.params.id, 'Report ID')
      const updates = validateUpdateReportBody(req.body)

      const existing = await ReportModel.findById(id)
      if (!existing) {
        return next(createHttpError(404, 'REPORT_NOT_FOUND', 'Report not found.'))
      }

      const updated = await ReportModel.findByIdAndUpdate(
        id,
        {
          $set: {
            ...updates,
            resolvedBy: req.user._id,
          },
        },
        { new: true, runValidators: true },
      )
        .populate('reporterId', 'fullName role')
        .populate('resolvedBy', 'fullName')

      return res.status(200).json({
        success: true,
        message: `Report marked as ${updates.status}.`,
        data: { report: serializeReport(updated) },
      })
    } catch (error) {
      return next(error)
    }
  }

  return {
    getStats,
    getUsers,
    updateUserStatus,
    getListings,
    updateListingModeration,
    deleteListingPermanently,
    getReports,
    updateReport,
  }
}

const defaultController = createAdminController()

export const getStats = defaultController.getStats
export const getUsers = defaultController.getUsers
export const updateUserStatus = defaultController.updateUserStatus
export const getListings = defaultController.getListings
export const updateListingModeration = defaultController.updateListingModeration
export const deleteListingPermanently = defaultController.deleteListingPermanently
export const getReports = defaultController.getReports
export const updateReport = defaultController.updateReport
