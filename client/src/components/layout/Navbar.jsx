import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Home, LogOut, Menu, PlusCircle, User, X } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { usePreviewUI } from '../../context/PreviewUIContext'
import { getRoleLabel } from '../../utils/authValidation'
import { Badge } from '../common/Badge'
import { Button } from '../common/Button'

const NAV_LINKS = [
  { label: 'Home', to: '/', match: (loc) => loc.pathname === '/' && !loc.hash },
  {
    label: 'Browse Rooms',
    to: '/listings',
    match: (loc) => loc.pathname.startsWith('/listings'),
  },
  {
    label: 'Categories',
    to: '/#categories',
    match: (loc) => loc.pathname === '/' && loc.hash === '#categories',
  },
  {
    label: 'How It Works',
    to: '/#how-it-works',
    match: (loc) => loc.pathname === '/' && loc.hash === '#how-it-works',
  },
]

function BrandLogo() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2.5 rounded-xl py-1 pr-1 text-slate-900 hover:opacity-90 shrink-0"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-xs">
        <Home className="h-5 w-5" aria-hidden="true" />
      </span>
      <span className="font-display text-lg font-extrabold tracking-tight text-slate-900 sm:text-xl">
        Room<span className="text-brand-600">Dekho</span>
      </span>
    </Link>
  )
}

export function Navbar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { openNotice } = usePreviewUI()
  const { isAuthenticated, userProfile, firebaseUser, loading, logout } = useAuth()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const drawerRef = useRef(null)
  const drawerId = useId()

  useEffect(() => {
    const dialog = drawerRef.current
    if (!dialog) return

    if (drawerOpen && !dialog.open) {
      dialog.showModal()
    } else if (!drawerOpen && dialog.open) {
      dialog.close()
    }
  }, [drawerOpen])

  const closeDrawer = () => setDrawerOpen(false)

  const handleListPropertyNotice = () => {
    closeDrawer()
    openNotice({
      phase: 'Phase 3 Feature',
      title: 'Owner listing management is coming next',
      message:
        'Creating, editing, and uploading photos for properties (plus manual availability toggles) will be built in Phase 3 with Express, MongoDB, and Cloudinary. Right now, listings remain sample preview data.',
    })
  }

  const handleLogout = async () => {
    closeDrawer()
    await logout()
    navigate('/', { replace: true })
  }

  const displayName =
    userProfile?.fullName ||
    firebaseUser?.displayName ||
    firebaseUser?.email?.split('@')[0] ||
    'Account'

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <BrandLogo />

        {/* Primary Desktop Navigation */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 lg:flex"
        >
          <ul className="flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const isCurrent = item.match(location)
              return (
                <li key={item.label}>
                  <Link
                    to={item.to}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={`relative inline-flex min-h-10 items-center rounded-lg px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                      isCurrent
                        ? 'bg-brand-50 text-brand-800 after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand-600'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-2 lg:flex shrink-0">
          <button
            type="button"
            onClick={handleListPropertyNotice}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50 transition-colors whitespace-nowrap"
          >
            <PlusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>List property</span>
          </button>

          {loading ? (
            <div className="h-9 w-28 rounded-xl bg-slate-100 animate-pulse" aria-hidden="true" />
          ) : isAuthenticated ? (
            <>
              <Link
                to="/profile"
                aria-current={location.pathname === '/profile' ? 'page' : undefined}
                className={`inline-flex min-h-10 items-center gap-2 rounded-xl border px-3 py-1.5 text-sm font-semibold transition-colors whitespace-nowrap ${
                  location.pathname === '/profile'
                    ? 'border-brand-300 bg-brand-50 text-brand-800'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <User className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                <span className="max-w-32 truncate">{displayName}</span>
                {userProfile?.role ? (
                  <Badge tone="brand" className="hidden xl:inline-flex">
                    {getRoleLabel(userProfile.role)}
                  </Badge>
                ) : null}
              </Link>
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="min-h-10 whitespace-nowrap"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Log out</span>
              </Button>
            </>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                to="/login"
                className="min-h-10 whitespace-nowrap"
              >
                Log in
              </Button>
              <Button
                variant="primary"
                size="sm"
                to="/register"
                className="min-h-10 whitespace-nowrap"
              >
                Sign up
              </Button>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          aria-expanded={drawerOpen}
          aria-controls={drawerId}
          aria-label="Open navigation menu"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-800 hover:bg-slate-50 lg:hidden shrink-0"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Mobile Navigation Drawer (native modal dialog) */}
      <dialog
        ref={drawerRef}
        id={drawerId}
        aria-label="Mobile navigation"
        onClose={closeDrawer}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            closeDrawer()
          }
        }}
        className="rd-drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none max-w-none w-[min(85dvw,22rem)] border-l border-slate-200 bg-white p-0 text-slate-900 shadow-2xl"
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
            <span className="font-display text-lg font-extrabold tracking-tight text-slate-900">
              Room<span className="text-brand-600">Dekho</span>
            </span>
            <button
              type="button"
              onClick={closeDrawer}
              aria-label="Close navigation menu"
              autoFocus
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <nav aria-label="Mobile primary" className="flex-1 overflow-y-auto px-4 py-5">
            <ul className="space-y-1">
              {NAV_LINKS.map((item) => {
                const isCurrent = item.match(location)
                return (
                  <li key={item.label}>
                    <Link
                      to={item.to}
                      onClick={closeDrawer}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={`flex min-h-12 items-center rounded-xl px-4 text-base font-medium transition-colors ${
                        isCurrent
                          ? 'border-l-4 border-brand-600 bg-brand-50 text-brand-800'
                          : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      {item.label}
                    </Link>
                  </li>
                )
              })}
            </ul>

            <div className="my-6 border-t border-slate-200" />

            <div className="space-y-3">
              <Button
                variant="secondary"
                className="w-full"
                onClick={handleListPropertyNotice}
              >
                <PlusCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                List your property
              </Button>

              {isAuthenticated ? (
                <>
                  <Link
                    to="/profile"
                    onClick={closeDrawer}
                    className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-900"
                  >
                    <span className="inline-flex min-w-0 items-center gap-2">
                      <User className="h-4 w-4 shrink-0 text-brand-700" aria-hidden="true" />
                      <span className="truncate">{displayName}</span>
                    </span>
                    {userProfile?.role ? (
                      <Badge tone="brand">{getRoleLabel(userProfile.role)}</Badge>
                    ) : null}
                  </Link>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleLogout}
                  >
                    <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Log out
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="outline"
                    className="w-full"
                    to="/login"
                    onClick={closeDrawer}
                  >
                    Log in
                  </Button>
                  <Button
                    variant="primary"
                    className="w-full"
                    to="/register"
                    onClick={closeDrawer}
                  >
                    Sign up
                  </Button>
                </>
              )}
            </div>
          </nav>

          <div className="border-t border-slate-200 bg-slate-50 px-5 py-4 text-xs leading-relaxed text-slate-600">
            Phase 1 preview uses sample placeholder listings. No payments or automatic bookings.
          </div>
        </div>
      </dialog>
    </header>
  )
}
