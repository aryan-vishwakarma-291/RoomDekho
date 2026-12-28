import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Loader2,
  Lock,
  MessageCircle,
  MessageSquareText,
  RefreshCw,
  User,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { useMessages } from '../../context/MessagesContext'
import {
  fetchReceivedEnquiries,
  updateEnquiryStatus,
} from '../../services/api'
import {
  ENQUIRY_STATUS_META,
  getAllowedOwnerStatusOptions,
  validateOwnerEnquiryUpdate,
} from '../../utils/enquiryValidation'
import { Badge } from '../common/Badge'
import { Button } from '../common/Button'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { EmptyState } from '../common/EmptyState'

const PAGE_LIMIT = 8

function formatDate(value) {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function OwnerEnquiryCard({ enquiry, onUpdated, onConflict }) {
  const { getIdToken } = useAuth()
  const [status, setStatus] = useState(enquiry.status)
  const [ownerResponse, setOwnerResponse] = useState(enquiry.ownerResponse || '')
  const [syncedSnapshot, setSyncedSnapshot] = useState({
    status: enquiry.status,
    ownerResponse: enquiry.ownerResponse || '',
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [savedNotice, setSavedNotice] = useState(false)
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false)

  // Keep local draft synchronized if server/socket updates status or response externally.
  const incomingResponse = enquiry.ownerResponse || ''
  if (
    enquiry.status !== syncedSnapshot.status ||
    incomingResponse !== syncedSnapshot.ownerResponse
  ) {
    setSyncedSnapshot({
      status: enquiry.status,
      ownerResponse: incomingResponse,
    })
    setStatus(enquiry.status)
    setOwnerResponse(incomingResponse)
    setError('')
    setConfirmCloseOpen(false)
  }

  const isClosed = enquiry.status === 'closed'
  const allowedOptions = getAllowedOwnerStatusOptions(enquiry.status)
  const statusMeta =
    ENQUIRY_STATUS_META[enquiry.status] || ENQUIRY_STATUS_META.pending
  const hasChanges =
    !isClosed &&
    (status !== enquiry.status ||
      ownerResponse.trim() !== incomingResponse.trim())

  const performSave = async () => {
    setError('')
    setSavedNotice(false)

    const { errors, payload } = validateOwnerEnquiryUpdate({
      status,
      ownerResponse,
    })
    if (Object.keys(errors).length > 0) {
      setError(errors.status || errors.ownerResponse)
      return
    }

    setSaving(true)
    try {
      const token = await getIdToken()
      if (!token) {
        throw new Error('Please log in again to update enquiries.')
      }
      const updated = await updateEnquiryStatus(token, enquiry.id, payload)
      setSyncedSnapshot({
        status: updated.status,
        ownerResponse: updated.ownerResponse || '',
      })
      setStatus(updated.status)
      setOwnerResponse(updated.ownerResponse || '')
      setConfirmCloseOpen(false)
      setSavedNotice(true)
      onUpdated(updated)
    } catch (err) {
      setConfirmCloseOpen(false)
      setError(err?.message || 'Could not update enquiry status.')
      if (err?.status === 409) {
        onConflict?.()
      }
    } finally {
      setSaving(false)
    }
  }

  const handleSave = async (event) => {
    event.preventDefault()
    if (isClosed) return

    const { errors } = validateOwnerEnquiryUpdate({
      status,
      ownerResponse,
    })
    if (Object.keys(errors).length > 0) {
      setError(errors.status || errors.ownerResponse)
      return
    }

    if (status === 'closed' && enquiry.status !== 'closed') {
      setConfirmCloseOpen(true)
      return
    }

    await performSave()
  }

  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
            <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600">
              <User className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              <span>
                {enquiry.renter?.fullName || 'Renter'}
                {enquiry.renter?.city ? ` · ${enquiry.renter.city}` : ''}
              </span>
            </span>
          </div>

          <h3 className="mt-2 text-base font-bold text-slate-900">
            {enquiry.listing ? (
              enquiry.listing.isAvailable ? (
                <Link
                  to={`/listings/${enquiry.listing.id}`}
                  className="inline-flex items-center gap-1.5 hover:text-brand-700"
                >
                  <span>{enquiry.listing.title}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </Link>
              ) : (
                enquiry.listing.title
              )
            ) : (
              'Deleted listing'
            )}
          </h3>
        </div>

        <span className="text-xs text-slate-500 shrink-0">
          {formatDate(enquiry.createdAt)}
        </span>
      </div>

      <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
        <p className="whitespace-pre-line text-sm text-slate-800">
          {enquiry.message}
        </p>
        {enquiry.preferredMoveIn ? (
          <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
            <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
            Preferred move-in: {formatDate(enquiry.preferredMoveIn)}
          </p>
        ) : null}
      </div>

      {isClosed ? (
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          {incomingResponse ? (
            <div className="rounded-xl border border-brand-200 bg-brand-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-800">
                Response note
              </p>
              <p className="mt-1 whitespace-pre-line text-sm text-slate-900">
                {incomingResponse}
              </p>
            </div>
          ) : null}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="inline-flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900">
              <Lock className="h-3.5 w-3.5 shrink-0 text-amber-700" aria-hidden="true" />
              <span>
                This enquiry is closed. It cannot be reopened or edited, and chat
                remains read-only.
              </span>
            </p>
            <Button
              variant="outline"
              size="sm"
              to={`/messages/${enquiry.id}`}
            >
              <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View chat</span>
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSave} className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          <div className="grid gap-3 sm:grid-cols-[12rem_1fr]">
            <div>
              <label
                htmlFor={`enq-status-${enquiry.id}`}
                className="text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Enquiry status
              </label>
              <select
                id={`enq-status-${enquiry.id}`}
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value)
                  setSavedNotice(false)
                }}
                className="mt-1 min-h-10 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-900 focus:border-brand-600 focus:bg-white"
              >
                {allowedOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor={`enq-resp-${enquiry.id}`}
                className="text-xs font-semibold uppercase tracking-wide text-slate-600"
              >
                Response note{' '}
                <span className="font-normal normal-case text-slate-500">
                  (optional)
                </span>
              </label>
              <input
                id={`enq-resp-${enquiry.id}`}
                type="text"
                maxLength={1000}
                value={ownerResponse}
                onChange={(event) => {
                  setOwnerResponse(event.target.value)
                  setSavedNotice(false)
                }}
                placeholder="e.g. Visit available tomorrow after 5 PM."
                className="mt-1 min-h-10 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-h-5">
              {error ? (
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {error}
                </p>
              ) : savedNotice ? (
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Saved. Listing availability was not changed.
                </p>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                to={`/messages/${enquiry.id}`}
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Message renter</span>
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                disabled={saving || !hasChanges}
              >
                {saving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : null}
                <span>{saving ? 'Saving...' : 'Save update'}</span>
              </Button>
            </div>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={confirmCloseOpen}
        title="Close this enquiry?"
        message="Once closed, this enquiry cannot be reopened or edited, and its chat thread becomes read-only. Room availability will not change."
        confirmLabel="Close enquiry"
        tone="warning"
        loading={saving}
        onConfirm={performSave}
        onCancel={() => setConfirmCloseOpen(false)}
      />
    </li>
  )
}

export function OwnerEnquiriesSection() {
  const { getIdToken } = useAuth()
  const { socket } = useMessages()
  const [items, setItems] = useState([])
  const [counts, setCounts] = useState({
    total: 0,
    pending: 0,
    responded: 0,
    closed: 0,
  })
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  useEffect(() => {
    let cancelled = false

    async function load() {
      try {
        const token = await getIdToken()
        if (!token) {
          throw new Error('Please log in again to view received enquiries.')
        }
        const result = await fetchReceivedEnquiries(token, {
          status: statusFilter,
          page,
          limit: PAGE_LIMIT,
        })
        if (!cancelled) {
          setItems(result.items)
          setCounts(result.counts)
          setPagination(result.pagination)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Could not load incoming enquiries.')
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [getIdToken, statusFilter, page, reloadTick])

  useEffect(() => {
    if (!socket) return undefined

    const handleStatusUpdated = (payload) => {
      if (!payload?.enquiryId || !payload?.status) return
      const targetId = String(payload.enquiryId)
      setItems((prev) => {
        const next = prev.map((item) =>
          String(item.id) === targetId
            ? {
                ...item,
                status: payload.status,
                ownerResponse:
                  payload.ownerResponse !== undefined
                    ? payload.ownerResponse
                    : item.ownerResponse,
                updatedAt: payload.updatedAt || item.updatedAt,
              }
            : item,
        )
        if (statusFilter && payload.status !== statusFilter) {
          return next.filter((item) => String(item.id) !== targetId)
        }
        return next
      })
      setReloadTick((prev) => prev + 1)
    }

    socket.on('enquiry:statusUpdated', handleStatusUpdated)
    return () => {
      socket.off('enquiry:statusUpdated', handleStatusUpdated)
    }
  }, [socket, statusFilter])

  const handleFilterChange = (next) => {
    setLoading(true)
    setStatusFilter(next)
    setPage(1)
  }

  const handleRefresh = () => {
    setLoading(true)
    setError('')
    setReloadTick((prev) => prev + 1)
  }

  const handleEnquiryUpdated = (updated) => {
    setItems((prev) => {
      const next = prev.map((item) => (item.id === updated.id ? updated : item))
      if (statusFilter && updated.status !== statusFilter) {
        return next.filter((item) => item.id !== updated.id)
      }
      return next
    })
    setReloadTick((prev) => prev + 1)
  }

  return (
    <section
      id="enquiries"
      aria-labelledby="owner-enquiries-heading"
      className="mt-12 border-t border-slate-200 pt-10"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-700">
            <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
            Enquiries
          </p>
          <h2
            id="owner-enquiries-heading"
            className="mt-1 text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl"
          >
            Incoming renter enquiries
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Review enquiries and respond manually. Updating an enquiry status never
            changes room availability.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleRefresh}
          disabled={loading}
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </Button>
      </div>

      {/* Filter Tabs with Counts */}
      <div className="mt-5 flex flex-wrap gap-2">
        {[
          { value: '', label: 'All', count: counts.total },
          { value: 'pending', label: 'Pending', count: counts.pending },
          { value: 'responded', label: 'Responded', count: counts.responded },
          { value: 'closed', label: 'Closed', count: counts.closed },
        ].map((tab) => {
          const active = statusFilter === tab.value
          return (
            <button
              key={tab.value || 'all'}
              type="button"
              onClick={() => handleFilterChange(tab.value)}
              aria-pressed={active}
              className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-brand-400 hover:bg-brand-50'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] tabular-nums ${
                  active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {tab.count}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Loading enquiries...</span>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"
          >
            <div className="flex items-start gap-2">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                aria-hidden="true"
              />
              <span>{error}</span>
            </div>
            <Button variant="outline" size="sm" onClick={handleRefresh}>
              Retry
            </Button>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={MessageSquareText}
            title={
              statusFilter
                ? `No ${statusFilter} enquiries`
                : 'No enquiries received yet'
            }
            description={
              statusFilter
                ? 'Select another status tab to check other enquiries.'
                : 'When renters submit enquiries on your active listings, they will appear here.'
            }
          />
        ) : (
          <>
            <ul className="space-y-4">
              {items.map((enquiry) => (
                <OwnerEnquiryCard
                  key={enquiry.id}
                  enquiry={enquiry}
                  onUpdated={handleEnquiryUpdated}
                  onConflict={() => setReloadTick((prev) => prev + 1)}
                />
              ))}
            </ul>

            {pagination.totalPages > 1 ? (
              <nav
                aria-label="Incoming enquiries pagination"
                className="mt-6 flex flex-wrap items-center justify-center gap-2"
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
                  Page {pagination.page} of {pagination.totalPages}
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
    </section>
  )
}
