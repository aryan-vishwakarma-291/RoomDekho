import { useCallback, useEffect, useMemo, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { RoleRoute } from './components/auth/RoleRoute'
import { NoticeDialog } from './components/common/NoticeDialog'
import { Layout } from './components/layout/Layout'
import { ListingPreviewDialog } from './components/listings/ListingPreviewDialog'
import { PreviewUIContext } from './context/PreviewUIContext'
import { AdminDashboardPage } from './pages/AdminDashboardPage'
import { CreateListingPage } from './pages/CreateListingPage'
import { EditListingPage } from './pages/EditListingPage'
import { FavoritesPage } from './pages/FavoritesPage'
import { HomePage } from './pages/HomePage'
import { ListingDetailPage } from './pages/ListingDetailPage'
import { ListingsPage } from './pages/ListingsPage'
import { LoginPage } from './pages/LoginPage'
import { MessagesPage } from './pages/MessagesPage'
import { MyEnquiriesPage } from './pages/MyEnquiriesPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { OwnerDashboardPage } from './pages/OwnerDashboardPage'
import { ProfilePage } from './pages/ProfilePage'
import { RegisterPage } from './pages/RegisterPage'

const ROUTE_TITLES = {
  '/': 'RoomDekho — Find Rooms, PGs, Flats & Apartments Directly',
  '/listings': 'Browse Listings | RoomDekho',
  '/login': 'Log In | RoomDekho',
  '/register': 'Create Account | RoomDekho',
  '/onboarding': 'Complete Profile | RoomDekho',
  '/profile': 'My Profile | RoomDekho',
  '/favorites': 'My Favourites | RoomDekho',
  '/enquiries': 'My Enquiries | RoomDekho',
  '/messages': 'Messages | RoomDekho',
  '/admin': 'Admin Dashboard | RoomDekho',
  '/owner/dashboard': 'Owner Dashboard | RoomDekho',
  '/owner/listings/new': 'Create Listing | RoomDekho',
}

function resolvePageTitle(pathname) {
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname]
  if (/^\/owner\/listings\/[^/]+\/edit$/.test(pathname)) {
    return 'Edit Listing | RoomDekho'
  }
  if (/^\/listings\/[^/]+$/.test(pathname)) {
    return 'Listing Details | RoomDekho'
  }
  if (/^\/messages\/[^/]+$/.test(pathname)) {
    return 'Messages | RoomDekho'
  }
  return 'Page Not Found | RoomDekho'
}

function ScrollAndTitleManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    document.title = resolvePageTitle(pathname)

    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        target.scrollIntoView({ behavior: 'smooth' })
        return
      }
    }

    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname, hash])

  return null
}

export default function App() {
  const [notice, setNotice] = useState(null)
  const [previewListing, setPreviewListing] = useState(null)

  const openNotice = useCallback((payload) => {
    setNotice(payload)
  }, [])

  const openListingPreview = useCallback((listing) => {
    setPreviewListing(listing)
  }, [])

  const contextValue = useMemo(
    () => ({ openNotice, openListingPreview }),
    [openNotice, openListingPreview],
  )

  return (
    <PreviewUIContext.Provider value={contextValue}>
      <ScrollAndTitleManager />
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/listings" element={<ListingsPage />} />
          <Route path="/listings/:id" element={<ListingDetailPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route
            path="/onboarding"
            element={
              <ProtectedRoute allowOnboarding>
                <OnboardingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/favorites"
            element={
              <ProtectedRoute>
                <RoleRoute allowedRoles={['renter']}>
                  <FavoritesPage />
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/enquiries"
            element={
              <ProtectedRoute>
                <RoleRoute allowedRoles={['renter']}>
                  <MyEnquiriesPage />
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/messages"
            element={
              <ProtectedRoute>
                <RoleRoute allowedRoles={['renter', 'owner']}>
                  <MessagesPage />
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/messages/:enquiryId"
            element={
              <ProtectedRoute>
                <RoleRoute allowedRoles={['renter', 'owner']}>
                  <MessagesPage />
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <RoleRoute allowedRoles={['admin']}>
                  <AdminDashboardPage />
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner/dashboard"
            element={
              <ProtectedRoute>
                <RoleRoute allowedRoles={['owner']}>
                  <OwnerDashboardPage />
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner/listings/new"
            element={
              <ProtectedRoute>
                <RoleRoute allowedRoles={['owner']}>
                  <CreateListingPage />
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route
            path="/owner/listings/:id/edit"
            element={
              <ProtectedRoute>
                <RoleRoute allowedRoles={['owner']}>
                  <EditListingPage />
                </RoleRoute>
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>

      <NoticeDialog notice={notice} onClose={() => setNotice(null)} />
      <ListingPreviewDialog
        listing={previewListing}
        onClose={() => setPreviewListing(null)}
      />
    </PreviewUIContext.Provider>
  )
}
