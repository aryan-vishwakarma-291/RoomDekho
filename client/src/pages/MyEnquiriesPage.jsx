import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Calendar,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  MapPin,
  MessageCircle,
  MessageSquareText,
  RefreshCw,
} from 'lucide-react'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { EmptyState } from '../components/common/EmptyState'
import { SkeletonCard } from '../components/common/SkeletonCard'
import { useAuth } from '../context/AuthContext'
import { useMessages } from '../context/MessagesContext'
import { fetchSentEnquiries } from '../services/api'
import {
  ENQUIRY_STATUS_META,
  ENQUIRY_STATUS_OPTIONS,
} from '../utils/enquiryValidation'
import { AVAILABILITY_META, formatINR } from '../utils/format'

const PAGE_LIMIT = 9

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

export function MyEnquiriesPage() {
  const { getIdToken } = useAuth()
  const { socket } = useMessages()
  const [items, setItems] = useState([])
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
          throw new Error('Please log in again to view your enquiries.')
        }
        const result = await fetchSentEnquiries(token, {
          status: statusFilter,
          page,
          limit: PAGE_LIMIT,
        })
        if (!cancelled) {
          setItems(result.items)
          setPagination(result.pagination)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Could not load your enquiries.')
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

  const handleStatusChange = (nextStatus) => {
    setLoading(true)
    setStatusFilter(nextStatus)
    setPage(1)
  }

  const handleRetry = () => {
    setLoading(true)
    setError('')
    setReloadTick((prev) => prev + 1)
  }

  const handlePageChange = (nextPage) => {
    if (nextPage === page || nextPage < 1 || nextPage > pagination.totalPages) {
      return
    }
    setLoading(true)
    setPage(nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-700">
            <MessageSquareText className="h-3.5 w-3.5" aria-hidden="true" />
            Renter Activity
          </p>
          <h1 className="mt-1.5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            My Enquiries
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Track the status of enquiries you sent to property owners.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRetry}
            disabled={loading}
          >
            <RefreshCw
              className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </Button>
          <Button variant="outline" size="sm" to="/listings">
            Browse rooms
          </Button>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="mt-6 flex flex-wrap gap-2">
        {[{ value: '', label: 'All' }, ...ENQUIRY_STATUS_OPTIONS].map((opt) => {
          const active = statusFilter === opt.value
          return (
            <button
              key={opt.value || 'all'}
              type="button"
              onClick={() => handleStatusChange(opt.value)}
              aria-pressed={active}
              className={`min-h-9 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-brand-400 hover:bg-brand-50'
              }`}
            >
              {opt.label}
            </button>
          )
        })}
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2">
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900"
          >
            <div className="flex items-start gap-3">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
                aria-hidden="true"
              />
              <div>
                <h2 className="text-base font-bold">Could not load enquiries</h2>
                <p className="mt-1 text-sm text-rose-800">{error}</p>
              </div>
            </div>
            <div className="mt-4">
              <Button variant="primary" size="sm" onClick={handleRetry}>
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                Try again
              </Button>
            </div>
          </div>
        ) : items.length === 0 ? (
          <EmptyState
            icon={MessageSquareText}
            title={
              statusFilter
                ? `No ${statusFilter} enquiries`
                : 'You have not sent any enquiries yet'
            }
            description={
              statusFilter
                ? 'Try selecting a different status filter to view your other enquiries.'
                : 'Open any listing detail page and submit an enquiry to ask about visits, rent, or rules.'
            }
            actionLabel={statusFilter ? 'Show all enquiries' : 'Browse rooms'}
            onAction={statusFilter ? () => handleStatusChange('') : undefined}
            actionTo={statusFilter ? undefined : '/listings'}
          />
        ) : (
          <>
            <ul className="space-y-4">
              {items.map((enquiry) => {
                const statusMeta =
                  ENQUIRY_STATUS_META[enquiry.status] || ENQUIRY_STATUS_META.pending
                const listing = enquiry.listing
                const availMeta = listing
                  ? AVAILABILITY_META[listing.availabilityStatus] ||
                    AVAILABILITY_META.available
                  : null
                const sentOn = formatDate(enquiry.createdAt)
                const moveIn = formatDate(enquiry.preferredMoveIn)

                return (
                  <li
                    key={enquiry.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
                          {availMeta ? (
                            <Badge tone={availMeta.tone} showStatusIcon>
                              Listing: {availMeta.label}
                            </Badge>
                          ) : null}
                        </div>

                        {listing ? (
                          <h2 className="mt-2.5 text-lg font-bold text-slate-900">
                            {listing.isAvailable ? (
                              <Link
                                to={`/listings/${listing.id}`}
                                className="inline-flex items-center gap-1.5 hover:text-brand-700"
                              >
                                <span>{listing.title}</span>
                                <ExternalLink
                                  className="h-4 w-4 shrink-0"
                                  aria-hidden="true"
                                />
                              </Link>
                            ) : (
                              listing.title
                            )}
                          </h2>
                        ) : (
                          <h2 className="mt-2.5 text-base font-bold text-slate-700">
                            Listing removed or no longer available
                          </h2>
                        )}

                        {listing ? (
                          <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              <MapPin
                                className="h-3.5 w-3.5 shrink-0 text-brand-600"
                                aria-hidden="true"
                              />
                              {listing.location?.locality}, {listing.location?.city}
                            </span>
                            <span className="font-semibold tabular-nums text-slate-900">
                              {formatINR(listing.rent)}/mo
                            </span>
                          </p>
                        ) : null}
                      </div>

                      <div className="text-xs text-slate-500 sm:text-right shrink-0">
                        {sentOn ? <p>Sent {sentOn}</p> : null}
                        {enquiry.owner?.fullName ? (
                          <p className="mt-0.5 font-medium text-slate-700">
                            Owner: {enquiry.owner.fullName}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                        Your message
                      </p>
                      <p className="mt-1 whitespace-pre-line text-sm text-slate-800">
                        {enquiry.message}
                      </p>
                      {moveIn ? (
                        <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-slate-600">
                          <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                          Preferred move-in: {moveIn}
                        </p>
                      ) : null}
                    </div>

                    {enquiry.ownerResponse ? (
                      <div className="mt-3 rounded-xl border border-brand-200 bg-brand-50/70 p-3.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-800">
                          Owner response
                        </p>
                        <p className="mt-1 whitespace-pre-line text-sm text-slate-900">
                          {enquiry.ownerResponse}
                        </p>
                      </div>
                    ) : null}

                    <div className="mt-4 flex justify-end border-t border-slate-100 pt-3">
                      <Button
                        variant="secondary"
                        size="sm"
                        to={`/messages/${enquiry.id}`}
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {enquiry.status === 'closed'
                            ? 'View messages'
                            : 'Open messages'}
                        </span>
                      </Button>
                    </div>
                  </li>
                )
              })}
            </ul>

            {pagination.totalPages > 1 ? (
              <nav
                aria-label="Enquiries pagination"
                className="mt-8 flex flex-wrap items-center justify-center gap-2"
              >
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePageChange(page - 1)}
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
                  onClick={() => handlePageChange(page + 1)}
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
