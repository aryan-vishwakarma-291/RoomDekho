import { Listing } from '../models/Listing.js'
import { Report, serializeReport } from '../models/Report.js'
import { User } from '../models/User.js'
import { validateCreateReportBody } from '../utils/reportValidation.js'

function createHttpError(statusCode, code, message) {
  const error = new Error(message)
  error.statusCode = statusCode
  error.code = code
  return error
}

export function createReportController({
  ReportModel = Report,
  ListingModel = Listing,
  UserModel = User,
} = {}) {
  async function createReport(req, res, next) {
    try {
      const { targetType, targetId, reason, details } = validateCreateReportBody(req.body)
      const reporterId = req.user._id

      if (targetType === 'listing') {
        const listing = await ListingModel.findOne({
          _id: targetId,
          moderationStatus: 'active',
        })
        if (!listing) {
          return next(
            createHttpError(
              404,
              'LISTING_NOT_FOUND',
              'Listing not found or no longer available.',
            ),
          )
        }
        const ownerId = listing.ownerId?._id || listing.ownerId
        if (String(ownerId) === String(reporterId)) {
          return next(
            createHttpError(
              400,
              'CANNOT_REPORT_SELF',
              'You cannot report your own listing.',
            ),
          )
        }
      } else {
        if (String(targetId) === String(reporterId)) {
          return next(
            createHttpError(
              400,
              'CANNOT_REPORT_SELF',
              'You cannot report your own account.',
            ),
          )
        }
        const targetUser = await UserModel.findById(targetId)
        if (!targetUser) {
          return next(
            createHttpError(404, 'USER_NOT_FOUND', 'Reported user not found.'),
          )
        }
      }

      const existingOpen = await ReportModel.findOne({
        reporterId,
        targetType,
        targetId,
        status: 'open',
      })
      if (existingOpen) {
        return next(
          createHttpError(
            409,
            'DUPLICATE_REPORT',
            'You already have an open report for this item. Our moderation team will review it.',
          ),
        )
      }

      let created
      try {
        created = await ReportModel.create({
          reporterId,
          targetType,
          targetId,
          reason,
          details,
          status: 'open',
          adminNote: '',
          resolvedBy: null,
        })
      } catch (error) {
        if (error?.code === 11000) {
          return next(
            createHttpError(
              409,
              'DUPLICATE_REPORT',
              'You already have an open report for this item. Our moderation team will review it.',
            ),
          )
        }
        throw error
      }

      return res.status(201).json({
        success: true,
        message: 'Report submitted successfully. Thank you for keeping RoomDekho safe.',
        data: { report: serializeReport(created) },
      })
    } catch (error) {
      return next(error)
    }
  }

  return { createReport }
}

const defaultController = createReportController()

export const createReport = defaultController.createReport
