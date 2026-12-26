import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Handshake,
  MessageSquare,
  PlusCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { CategoryCard } from '../components/listings/CategoryCard'
import { ListingCard } from '../components/listings/ListingCard'
import { SearchBar } from '../components/listings/SearchBar'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { useAuth } from '../context/AuthContext'
import { usePreviewUI } from '../context/PreviewUIContext'
import {
  HERO_IMAGE,
  POPULAR_CITIES,
  SAMPLE_LISTINGS,
} from '../data/sampleListings'
import { CATEGORY_OPTIONS } from '../utils/format'

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    icon: Compass,
    title: 'Discover freely',
    description:
      'Browse rooms, PGs, flats, and apartments by city, locality, budget, and facilities — no login required.',
  },
  {
    step: '02',
    icon: MessageSquare,
    title: 'Enquire & talk directly',
    description:
      'Send an enquiry, call the owner, or start a real-time chat (enquiries and live chat arrive in Phase 5).',
  },
  {
    step: '03',
    icon: Handshake,
    title: 'Visit & move in',
    description:
      'Inspect the place in person and finalize off-platform. No online payment gates and no automatic booking locks.',
  },
]

const TRUST_POINTS = [
  {
    icon: ShieldCheck,
    title: 'Direct Owner Connect',
    description: 'Clear owner summaries and direct enquiries keep communication simple and transparent.',
  },
  {
    icon: Sparkles,
    title: 'No Hidden Booking Fees',
    description: 'RoomDekho MVP is strictly enquiry-based — zero online payment prompts or surprise charges.',
  },
  {
    icon: ClipboardCheck,
    title: 'Manual Availability Honesty',
    description: 'Enquiries never auto-lock a room. Owners update available, paused, or occupied status manually.',
  },
]

export function HomePage() {
  const navigate = useNavigate()
  const { isAuthenticated, userProfile } = useAuth()
  const { openNotice } = usePreviewUI()

  const featuredListings = SAMPLE_LISTINGS.filter((item) => item.isFeatured)
  const categoryCounts = SAMPLE_LISTINGS.reduce((acc, item) => {
    acc[item.category] = (acc[item.category] || 0) + 1
    return acc
  }, {})

  const handleOwnerCta = () => {
    if (isAuthenticated && userProfile && userProfile.role !== 'owner') {
      openNotice({
        phase: 'Owner Account Required',
        title: 'Property Owner account required',
        message:
          'Only Property Owner accounts can publish and manage listings on RoomDekho.',
      })
      return
    }
    navigate('/owner/dashboard')
  }

  return (
    <div>
      {/* Hero Section */}
      <section className="hero-surface border-b border-slate-200/80">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
          <div className="grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:gap-12">
            <div>
              <div className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border border-brand-200 bg-white/90 px-3.5 py-1.5 text-xs font-semibold text-brand-800 shadow-xs sm:rounded-full">
                <span className="h-2 w-2 rounded-full bg-brand-600" aria-hidden="true" />
                <span>Enquiry-based rental marketplace</span>
                <span className="text-slate-300" aria-hidden="true">•</span>
                <span className="text-amber-800">Phase 1 preview data</span>
              </div>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.1]">
                Find rooms, PGs, flats &amp; apartments —{' '}
                <span className="text-brand-700">directly from owners.</span>
              </h1>

              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                Browse transparent listings without creating an account. Compare
                monthly rent, deposit, and facilities upfront — no online
                payments or automatic booking locks.
              </p>

              <div className="mt-7">
                <SearchBar variant="hero" />
              </div>

              {/* Popular city quick links */}
              <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Popular:
                </span>
                {POPULAR_CITIES.map((city) => (
                  <Link
                    key={city}
                    to={`/listings?q=${encodeURIComponent(city)}`}
                    className="inline-flex min-h-8 items-center rounded-full border border-slate-200 bg-white/90 px-3 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
                  >
                    {city}
                  </Link>
                ))}
              </div>
            </div>

            {/* Hero visual frame */}
            <div className="relative">
              <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white p-2 shadow-xl">
                <div className="relative overflow-hidden rounded-2xl bg-slate-100">
                  <div className="aspect-[4/3] overflow-hidden">
                    <img
                      src={HERO_IMAGE.src}
                      alt={HERO_IMAGE.alt}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-28 bg-gradient-to-t from-slate-900/55 via-slate-900/15 to-transparent sm:block" />
                  <div className="flex flex-col items-start justify-between gap-2.5 border-t border-slate-200 bg-white px-4 py-3 sm:absolute sm:right-3 sm:bottom-3 sm:left-3 sm:flex-row sm:items-center sm:gap-3 sm:rounded-xl sm:border sm:border-white/60 sm:bg-white/94 sm:shadow-md sm:backdrop-blur-xs">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 sm:truncate">
                        Transparent Rent &amp; Deposit
                      </p>
                      <p className="text-xs text-slate-600 sm:truncate">
                        Direct owner enquiry · No brokerage fees
                      </p>
                    </div>
                    <Badge tone="available" showStatusIcon className="shrink-0">
                      Guest friendly
                    </Badge>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Property Categories */}
      <section
        id="categories"
        className="scroll-mt-20 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
      >
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
              Property Categories
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Explore stays that fit your routine
            </h2>
          </div>
          <Link
            to="/listings"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-800"
          >
            <span>View all categories</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORY_OPTIONS.map((category) => (
            <li key={category.id} className="h-full">
              <CategoryCard
                category={category}
                count={categoryCounts[category.id] || 0}
              />
            </li>
          ))}
        </ul>
      </section>

      {/* Featured Listings */}
      <section className="border-y border-slate-200/80 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                  Featured Preview
                </p>
                <Badge tone="amber">Sample placeholder data</Badge>
              </div>
              <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Featured rooms, PGs &amp; flats
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
                Sample listings showcasing RoomDekho&apos;s card layout, INR
                pricing format, and manual availability badges. Live database
                listings connect in Phases 3–4.
              </p>
            </div>
            <Button variant="outline" to="/listings" className="shrink-0">
              <span>Browse all {SAMPLE_LISTINGS.length} samples</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredListings.map((listing) => (
              <li key={listing.id} className="h-full">
                <ListingCard listing={listing} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* How RoomDekho Works */}
      <section
        id="how-it-works"
        className="scroll-mt-20 mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Simple Enquiry Flow
          </p>
          <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            How RoomDekho works
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
            Built to connect renters and owners honestly without forcing online
            payments or complicated booking checkout.
          </p>
        </div>

        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((item) => {
            const Icon = item.icon
            return (
              <li
                key={item.step}
                className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-card"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <span className="font-display text-2xl font-extrabold tabular-nums text-slate-200">
                    {item.step}
                  </span>
                </div>
                <h3 className="mt-5 text-lg font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {item.description}
                </p>
              </li>
            )
          })}
        </ol>
      </section>

      {/* Owner Callout Banner */}
      <section className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8 lg:pb-20">
        <div className="overflow-hidden rounded-3xl bg-brand-900 px-6 py-10 text-white shadow-xl sm:px-10 sm:py-12 lg:flex lg:items-center lg:justify-between lg:gap-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 px-3 py-1 text-xs font-semibold text-brand-100">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              For property owners
            </span>
            <h2 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-3xl">
              Have a spare room, PG, or flat? List it directly.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-brand-100/90 sm:text-base">
              Manage your own photos, monthly rent, security deposit, and
              availability status manually. Connect straight with genuine
              enquiries — zero commission checkout.
            </p>
          </div>
          <div className="mt-7 flex flex-wrap gap-3 lg:mt-0 lg:shrink-0">
            <Button
              variant="inverted"
              size="lg"
              onClick={handleOwnerCta}
            >
              <PlusCircle className="h-5 w-5" aria-hidden="true" />
              List your property
            </Button>
          </div>
        </div>
      </section>

      {/* Trust Highlights */}
      <section className="border-t border-slate-200/80 bg-slate-100/70">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-14">
          <ul className="grid gap-6 md:grid-cols-3">
            {TRUST_POINTS.map((point) => {
              const Icon = point.icon
              return (
                <li
                  key={point.title}
                  className="flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white p-5"
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      {point.title}
                    </h3>
                    <p className="mt-1 text-sm leading-relaxed text-slate-600">
                      {point.description}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      </section>
    </div>
  )
}
