import mongoose from 'mongoose'

export const REPORT_TARGET_TYPES = ['listing', 'user']
export const REPORT_REASONS = [
  'fake_listing',
  'scam_fraud',
  'inappropriate_content',
  'wrong_info',
  'harassment',
  'other',
]
export const REPORT_STATUSES = ['open', 'reviewed', 'resolved', 'dismissed']

const reportSchema = new mongoose.Schema(
  {
    reporterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reporter reference is required.'],
      index: true,
    },
    targetType: {
      type: String,
      required: [true, 'Report target type is required.'],
      enum: {
        values: REPORT_TARGET_TYPES,
        message: 'Target type must be listing or user.',
      },
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      required: [true, 'Report target ID is required.'],
    },
    reason: {
      type: String,
      required: [true, 'Report reason is required.'],
      enum: {
        values: REPORT_REASONS,
        message: 'Invalid report reason.',
      },
    },
    details: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Details must be at most 1000 characters.'],
    },
    status: {
      type: String,
      required: true,
      enum: {
        values: REPORT_STATUSES,
        message: 'Status must be open, reviewed, resolved, or dismissed.',
      },
      default: 'open',
    },
    adminNote: {
      type: String,
      default: '',
      trim: true,
      maxlength: [1000, 'Admin note must be at most 1000 characters.'],
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  },
)

reportSchema.index({ status: 1, createdAt: -1 })
reportSchema.index({ targetType: 1, targetId: 1 })
reportSchema.index(
  { reporterId: 1, targetType: 1, targetId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'open' },
  },
)

export function serializeReport(report) {
  if (!report) return null

  const rawReporter = report.reporterId
  const isPopulatedReporter =
    rawReporter &&
    typeof rawReporter === 'object' &&
    !Array.isArray(rawReporter) &&
    'fullName' in rawReporter

  const rawResolver = report.resolvedBy
  const isPopulatedResolver =
    rawResolver &&
    typeof rawResolver === 'object' &&
    !Array.isArray(rawResolver) &&
    'fullName' in rawResolver

  return {
    id: report._id?.toString ? report._id.toString() : String(report.id),
    reporterId: isPopulatedReporter
      ? rawReporter._id?.toString
        ? rawReporter._id.toString()
        : String(rawReporter.id || '')
      : rawReporter?.toString
        ? rawReporter.toString()
        : String(rawReporter || ''),
    targetType: report.targetType,
    targetId: report.targetId?.toString
      ? report.targetId.toString()
      : String(report.targetId || ''),
    reason: report.reason,
    details: report.details || '',
    status: report.status,
    adminNote: report.adminNote || '',
    resolvedBy: isPopulatedResolver
      ? {
          id: rawResolver._id?.toString
            ? rawResolver._id.toString()
            : String(rawResolver.id || ''),
          fullName: rawResolver.fullName || '',
        }
      : rawResolver?.toString
        ? rawResolver.toString()
        : null,
    ...(isPopulatedReporter
      ? {
          reporter: {
            id: rawReporter._id?.toString
              ? rawReporter._id.toString()
              : String(rawReporter.id || ''),
            fullName: rawReporter.fullName || '',
            role: rawReporter.role || '',
          },
        }
      : {}),
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
  }
}

export const Report =
  mongoose.models.Report || mongoose.model('Report', reportSchema)
