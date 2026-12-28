import { useEffect, useState } from 'react'
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { fetchAdminUsers, updateAdminUserStatus } from '../../services/api'
import { getRoleLabel } from '../../utils/authValidation'
import { Badge } from '../common/Badge'
import { Button } from '../common/Button'
import { ConfirmDialog } from '../common/ConfirmDialog'
import { EmptyState } from '../common/EmptyState'

const PAGE_LIMIT = 10

export function AdminUsersTab({ onStatsChange }) {
  const { getIdToken, userProfile } = useAuth()
  const [items, setItems] = useState([])
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  })
  const [page, setPage] = useState(1)
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [reloadTick, setReloadTick] = useState(0)

  const [confirmTarget, setConfirmTarget] = useState(null)
  const [updating, setUpdating] = useState(false)

  useEffect(() => {
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const token = await getIdToken()
        if (!token || cancelled) return
        const result = await fetchAdminUsers(token, {
          page,
          limit: PAGE_LIMIT,
          q,
          role,
          status,
        })
        if (!cancelled) {
          setItems(result.items)
          setPagination(result.pagination)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(err?.message || 'Could not load users.')
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }, 200)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [getIdToken, page, q, role, status, reloadTick])

  const handleConfirmAction = async () => {
    if (!confirmTarget) return
    const { user, nextStatus } = confirmTarget
    setError('')
    setFeedback('')
    setUpdating(true)

    try {
      const token = await getIdToken()
      if (!token) throw new Error('Please log in again.')
      const updated = await updateAdminUserStatus(token, user.id, nextStatus)
      setItems((prev) =>
        prev.map((item) => (item.id === user.id ? updated : item)),
      )
      setFeedback(
        nextStatus === 'suspended'
          ? `Suspended "${user.fullName}" and revoked active sessions.`
          : `Reactivated "${user.fullName}".`,
      )
      setConfirmTarget(null)
      if (onStatsChange) onStatsChange()
    } catch (err) {
      setError(err?.message || 'Could not update user status.')
      setConfirmTarget(null)
    } finally {
      setUpdating(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-card sm:grid-cols-[1fr_10rem_10rem_auto]">
        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <label htmlFor="admin-users-search" className="sr-only">
            Search users
          </label>
          <input
            id="admin-users-search"
            type="search"
            value={q}
            onChange={(e) => {
              setLoading(true)
              setQ(e.target.value)
              setPage(1)
            }}
            placeholder="Search name, email, or city..."
            className="min-h-10 w-full rounded-xl border border-slate-300 bg-white py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600"
          />
        </div>

        <label className="sr-only" htmlFor="admin-users-role">
          Filter by role
        </label>
        <select
          id="admin-users-role"
          value={role}
          onChange={(e) => {
            setLoading(true)
            setRole(e.target.value)
            setPage(1)
          }}
          className="min-h-10 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white"
        >
          <option value="">All roles</option>
          <option value="renter">Renter</option>
          <option value="owner">Owner</option>
          <option value="admin">Admin</option>
        </select>

        <label className="sr-only" htmlFor="admin-users-status">
          Filter by status
        </label>
        <select
          id="admin-users-status"
          value={status}
          onChange={(e) => {
            setLoading(true)
            setStatus(e.target.value)
            setPage(1)
          }}
          className="min-h-10 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white"
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>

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

      {feedback ? (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{feedback}</span>
        </div>
      ) : null}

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
          <span>Loading users...</span>
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No users match these filters"
          description="Try clearing the search term or selecting a different role or account status."
        />
      ) : (
        <>
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-card">
            <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">City</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {items.map((user) => {
                  const isSelf = String(user.id) === String(userProfile?.id)
                  const isAdmin = user.role === 'admin'
                  const isSuspended = user.status === 'suspended'

                  return (
                    <tr key={user.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-900">
                          {user.fullName}
                          {isSelf ? (
                            <span className="ml-1.5 text-xs font-normal text-slate-500">
                              (You)
                            </span>
                          ) : null}
                        </p>
                        <p className="text-xs text-slate-500">{user.email}</p>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={isAdmin ? 'brand' : 'subtle'}>
                          {getRoleLabel(user.role)}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge
                          tone={isSuspended ? 'occupied' : 'available'}
                          showStatusIcon
                        >
                          {isSuspended ? 'Suspended' : 'Active'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {user.city || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-slate-500">
                        {user.createdAt
                          ? new Date(user.createdAt).toLocaleDateString('en-IN')
                          : '—'}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        {isAdmin || isSelf ? (
                          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-400">
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                            Protected
                          </span>
                        ) : isSuspended ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              setConfirmTarget({ user, nextStatus: 'active' })
                            }
                          >
                            Reactivate
                          </Button>
                        ) : (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              setConfirmTarget({ user, nextStatus: 'suspended' })
                            }
                            className="border border-rose-200 text-rose-700 hover:bg-rose-50"
                          >
                            <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                            Suspend
                          </Button>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {pagination.totalPages > 1 ? (
            <nav
              aria-label="Users pagination"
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

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title={
          confirmTarget?.nextStatus === 'suspended'
            ? 'Suspend user account?'
            : 'Reactivate user account?'
        }
        message={
          confirmTarget?.nextStatus === 'suspended'
            ? `"${confirmTarget.user.fullName}" (${confirmTarget.user.email}) will immediately lose access to their account and messaging until reactivated.`
            : `"${confirmTarget?.user?.fullName}" (${confirmTarget?.user?.email}) will regain access to their RoomDekho account.`
        }
        confirmLabel={
          confirmTarget?.nextStatus === 'suspended'
            ? 'Suspend user'
            : 'Reactivate user'
        }
        tone={confirmTarget?.nextStatus === 'suspended' ? 'danger' : 'warning'}
        loading={updating}
        onConfirm={handleConfirmAction}
        onCancel={() => {
          if (!updating) setConfirmTarget(null)
        }}
      />
    </div>
  )
}
