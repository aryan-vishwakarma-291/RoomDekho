import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  Building2,
  Flag,
  MessageSquareText,
  RefreshCw,
  Shield,
  Users,
} from 'lucide-react'
import { AdminListingsTab } from '../components/admin/AdminListingsTab'
import { AdminReportsTab } from '../components/admin/AdminReportsTab'
import { AdminUsersTab } from '../components/admin/AdminUsersTab'
import { Button } from '../components/common/Button'
import { useAuth } from '../context/AuthContext'
import { fetchAdminStats } from '../services/api'

const TABS = [
  { id: 'users', label: 'Users', icon: Users },
  { id: 'listings', label: 'Listings', icon: Building2 },
  { id: 'reports', label: 'Reports', icon: Flag },
]

export function AdminDashboardPage() {
  const { getIdToken, userProfile } = useAuth()
  const [activeTab, setActiveTab] = useState('users')
  const [stats, setStats] = useState(null)
  const [statsLoading, setStatsLoading] = useState(true)
  const [statsError, setStatsError] = useState('')
  const [statsTick, setStatsTick] = useState(0)

  const refreshStats = useCallback(() => {
    setStatsLoading(true)
    setStatsTick((t) => t + 1)
  }, [])

  useEffect(() => {
    let cancelled = false
    async function loadStats() {
      try {
        const token = await getIdToken()
        if (!token || cancelled) return
        const data = await fetchAdminStats(token)
        if (!cancelled) {
          setStats(data)
          setStatsError('')
        }
      } catch (err) {
        if (!cancelled) {
          setStatsError(err?.message || 'Could not load dashboard statistics.')
        }
      } finally {
        if (!cancelled) setStatsLoading(false)
      }
    }
    loadStats()
    return () => {
      cancelled = true
    }
  }, [getIdToken, statsTick])

  const kpiCards = [
    {
      label: 'Total Users',
      value: stats?.users?.total,
      sub: stats
        ? `${stats.users.renters} renters · ${stats.users.owners} owners · ${stats.users.suspended} suspended`
        : '',
      icon: Users,
      accent: 'text-slate-900',
    },
    {
      label: 'Total Listings',
      value: stats?.listings?.total,
      sub: stats
        ? `${stats.listings.active} active · ${stats.listings.hidden} hidden · ${stats.listings.removed} removed`
        : '',
      icon: Building2,
      accent: 'text-brand-700',
    },
    {
      label: 'Enquiries',
      value: stats?.enquiries?.total,
      sub: stats
        ? `${stats.enquiries.pending} pending · ${stats.enquiries.responded} responded`
        : '',
      icon: MessageSquareText,
      accent: 'text-slate-900',
    },
    {
      label: 'Open Reports',
      value: stats?.reports?.open,
      sub: stats
        ? `${stats.reports.total} total · ${stats.reports.resolved} resolved`
        : '',
      icon: Flag,
      accent: stats?.reports?.open > 0 ? 'text-rose-700' : 'text-emerald-700',
    },
  ]

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-700">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Admin Console
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Platform Moderation &amp; Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Signed in as{' '}
            <span className="font-semibold text-slate-900">
              {userProfile?.fullName || 'Admin'}
            </span>
            . Manage accounts, listing visibility, and moderation reports.
          </p>
        </div>

        <Button
          variant="outline"
          size="md"
          onClick={refreshStats}
          disabled={statsLoading}
        >
          <RefreshCw
            className={`h-4 w-4 ${statsLoading ? 'animate-spin' : ''}`}
            aria-hidden="true"
          />
          <span>Refresh stats</span>
        </Button>
      </div>

      {/* Stats Error */}
      {statsError ? (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <span className="inline-flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            {statsError}
          </span>
          <Button variant="outline" size="sm" onClick={refreshStats}>
            Retry
          </Button>
        </div>
      ) : null}

      {/* KPI Grid */}
      <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-card"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {card.label}
                </p>
                <Icon className="h-4 w-4 text-slate-400" aria-hidden="true" />
              </div>
              <p
                className={`mt-2 font-display text-3xl font-extrabold tabular-nums ${card.accent}`}
              >
                {statsLoading && !stats ? '—' : (card.value ?? 0)}
              </p>
              {card.sub ? (
                <p className="mt-1.5 text-xs text-slate-500">{card.sub}</p>
              ) : null}
            </div>
          )
        })}
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="mt-8 flex flex-wrap gap-2 border-b border-slate-200 pb-3"
      >
        {TABS.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-semibold transition-colors ${
                active
                  ? 'border-brand-600 bg-brand-600 text-white shadow-xs'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.id === 'reports' && stats?.reports?.open > 0 ? (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                    active ? 'bg-white/25 text-white' : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {stats.reports.open}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>

      {/* Active Tab Content */}
      <div className="mt-6" role="tabpanel">
        {activeTab === 'users' ? (
          <AdminUsersTab onStatsChange={refreshStats} />
        ) : activeTab === 'listings' ? (
          <AdminListingsTab onStatsChange={refreshStats} />
        ) : (
          <AdminReportsTab onStatsChange={refreshStats} />
        )}
      </div>
    </section>
  )
}
