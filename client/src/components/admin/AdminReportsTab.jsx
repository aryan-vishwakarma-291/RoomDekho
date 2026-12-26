import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Flag,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { fetchAdminReports, updateAdminReport } from '../../services/api'
import { Badge } from '../common/Badge'
import { Button } from '../common/Button'
import { EmptyState } from '../common/EmptyState'

const PAGE_LIMIT = 10

const REPORT_STATUS_META = {
  open: { label: 'Open', tone: 'occupied' },
  reviewed: { label: 'Reviewed', tone: 'amber' },
  resolved: { label: 'Resolved', tone: 'available' },
  dismissed: { label: 'Dismissed', tone: 'subtle' },
}

const REASON_LABELS = {
  fake_listing: 'Fake / Misleading Listing',
  scam_fraud: 'Scam / Fraud',
  inappropriate_content: 'Inappropriate Content',
  wrong_info: 'Wrong Information',
  harassment: 'Harassment',
  other: 'Other',
}

function AdminReportCard({ report, onUpdated }) {
  const { getIdToken } = useAuth()
  const [status, setStatus] = useState(
    report.status === 'open' ? 'reviewed' : report.status,
  )
  const [adminNote, setAdminNote] = useState(report.adminNote || '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedNotice, setSavedNotice] = useState(false)

  const statusMeta = REPORT_STATUS_META[report.status] || REPORT_STATUS_META.open
  const hasChanges =
    status !== report.status ||
    adminNote.trim() !== (report.adminNote || '').trim()

  const handleSave = async (event) => {
    event.preventDefault()
    setError('')
    setSavedNotice(false)
    if (adminNote.trim().length > 1000) {
      setError('Admin note must be at most 1000 characters.')
      return
    }

    setSaving(true)
    try {
      const token = await getIdToken()
      if (!token) throw new Error('Please log in again.')
      const updated = await updateAdminReport(token, report.id, {
        status,
        adminNote: adminNote.trim(),
      })
      setStatus(updated.status)
      setAdminNote(updated.adminNote || '')
      setSavedNotice(true)
      onUpdated(updated)
    } catch (err) {
      setError(err?.message || 'Could not update report.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
            <Badge tone="neutral">
              {report.targetType === 'user' ? 'User Report' : 'Listing Report'}
            </Badge>
            <Badge tone="brand">
              {REASON_LABELS[report.reason] || report.reason}
            </Badge>
          </div>

          <div className="text-sm text-slate-900">
            <span className="font-semibold">Target: </span>
            {report.targetType === 'listing' ? (
              report.target ? (
                report.target.moderationStatus === 'active' ? (
                  <Link
                    to={`/listings/${report.target.id}`}
                    className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline"
                  >
                    <span>{report.target.title}</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                ) : (
                  <span className="font-medium">
                    {report.target.title} ({report.target.moderationStatus})
                  </span>
                )
              ) : (
                <span className="text-slate-500">Deleted listing</span>
              )
            ) : report.target ? (
              <span className="font-medium">
                {report.target.fullName} ({report.target.role} ·{' '}
                {report.target.status})
              </span>
            ) : (
              <span className="text-slate-500">Deleted user</span>
            )}
          </div>

          <p className="text-xs text-slate-600">
            Reported by{' '}
            <span className="font-semibold text-slate-800">
              {report.reporter?.fullName || 'Unknown'}
            </span>
            {report.reporter?.role ? ` (${report.reporter.role})` : ''}
            {report.resolvedBy?.fullName
              ? ` · Last updated by ${report.resolvedBy.fullName}`
              : ''}
          </p>
        </div>

        <span className="text-xs tabular-nums text-slate-500 shrink-0">
          {report.createdAt
            ? new Date(report.createdAt).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })
            : ''}
        </span>
      </div>

      {report.details ? (
        <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
            Reporter details
          </p>
          <p className="mt-1 whitespace-pre-line text-sm text-slate-800">
            {report.details}
          </p>
        </div>
      ) : null}

      <form
        onSubmit={handleSave}
        className="mt-4 space-y-3 border-t border-slate-100 pt-4"
      >
        <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
          <div>
            <label
              htmlFor={`rep-status-${report.id}`}
              className="text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Decision
            </label>
            <select
              id={`rep-status-${report.id}`}
              value={status}
              onChange={(e) => {
                setStatus(e.target.value)
                setSavedNotice(false)
              }}
              className="mt-1 min-h-10 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 focus:border-brand-600 focus:bg-white"
            >
              <option value="reviewed">Reviewed</option>
              <option value="resolved">Resolved</option>
              <option value="dismissed">Dismissed</option>
            </select>
          </div>
          <div>
            <label
              htmlFor={`rep-note-${report.id}`}
              className="text-xs font-semibold uppercase tracking-wide text-slate-600"
            >
              Admin note{' '}
              <span className="font-normal normal-case text-slate-500">
                (optional)
              </span>
            </label>
            <input
              id={`rep-note-${report.id}`}
              type="text"
              maxLength={1000}
              value={adminNote}
              onChange={(e) => {
                setAdminNote(e.target.value)
                setSavedNotice(false)
              }}
              placeholder="Document review outcome or moderation action..."
              className="mt-1 min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="min-h-5">
            {error ? (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                {error}
              </p>
            ) : savedNotice ? (
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                Report updated.
              </p>
            ) : null}
          </div>

          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={saving || !hasChanges}
          >
            {saving ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : null}
            <span>{saving ? 'Saving...' : 'Save decision'}</span>
          </Button>
        </div>
      </form>
    </li>
  )
}

export function AdminReportsTab({ onStatsChange }) {
  const { getIdToken } = useAuth()
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  })
  const [page, setPage] = useState(1)
  const [status, setStatus] = useState('')
  const [targetType, setTargetType] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const token = await getIdToken()
        if (!token || cancelled) return
        const result = await fetchAdminReports(token, {
          page,
          limit: PAGE_LIMIT,
          status,
          targetType,
        })
        if (!cancelled) {
          setItems(result.items)
          setPagination(result.pagination)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Could not load reports.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [getIdToken, page, status, targetType, reloadTick])

  const handleUpdated = (updated) => {
    setItems((prev) =>
      prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
    )
    if (status && updated.status !== status) {
      setReloadTick((t) => t + 1)
    }
    if (onStatsChange) onStatsChange()
  }

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card">
        <div className="flex flex-wrap gap-3">
          <label className="sr-only" htmlFor="admin-reports-status">
            Filter by report status
          </label>
          <select
            id="admin-reports-status"
            value={status}
            onChange={(e) => {
              setLoading(true)
              setStatus(e.target.value)
              setPage(1)
            }}
            className="min-h-10 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white"
          >
            <option value="">All statuses</option>
            <option value="open">Open</option>
            <option value="reviewed">Reviewed</option>
            <option value="resolved">Resolved</option>
            <option value="dismissed">Dismissed</option>
          </select>

          <label className="sr-only" htmlFor="admin-reports-target">
            Filter by target type
          </label>
          <select
            id="admin-reports-target"
            value={targetType}
            onChange={(e) => {
              setLoading(true)
              setTargetType(e.target.value)
              setPage(1)
            }}
            className="min-h-10 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white"
          >
            <option value="">All target types</option>
            <option value="listing">Listing reports</option>
            <option value="user">User reports</option>
          </select>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setLoading(true)
            setReloadTick((t) => t + 1)
          }}
          className="min-h-10"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {error}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setLoading(true)
              setReloadTick((t) => t + 1)
            }}
          >
            Retry
          </Button>
        </div>
      ) : null}

      {loading ? (
        <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Loading reports...</span>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Flag}
          title="No reports found"
          description="No moderation reports match your current filter selection."
        />
      ) : (
        <>
          <ul className="space-y-4">
            {items.map((report) => (
              <AdminReportCard
                key={report.id}
                report={report}
                onUpdated={handleUpdated}
              />
            ))}
          </ul>

          {pagination.totalPages > 1 ? (
            <nav
              aria-label="Reports pagination"
              className="flex flex-wrap items-center justify-center gap-2"
            >
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setLoading(true)
                  setPage((p) => Math.max(1, p - 1))
                }}
                disabled={page <= 1}
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                Previous
              </Button>
              <span className="px-3 text-sm font-medium tabular-nums text-slate-700">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total})
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setLoading(true)
                  setPage((p) => Math.min(pagination.totalPages, p + 1))
                }}
                disabled={page >= pagination.totalPages}
              >
                Next
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </Button>
            </nav>
          ) : null}
        </>
      )}
    </div>
  )
}
