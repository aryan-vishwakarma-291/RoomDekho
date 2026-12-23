import { useCallback, useEffect, useMemo, useState } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { ProtectedRoute } from './components/auth/ProtectedRoute'
import { NoticeDialog } from './components/common/NoticeDialog'
import { Layout } from './components/layout/Layout'
import { ListingPreviewDialog } from './components/listings/ListingPreviewDialog'
import { PreviewUIContext } from './context/PreviewUIContext'
import { HomePage } from './pages/HomePage'
import { ListingsPage } from './pages/ListingsPage'
import { LoginPage } from './pages/LoginPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { OnboardingPage } from './pages/OnboardingPage'
import { ProfilePage } from './pages/ProfilePage'
import { RegisterPage } from './pages/RegisterPage'

const ROUTE_TITLES = {
  '/': 'RoomDekho — Find Rooms, PGs, Flats & Apartments Directly',
  '/listings': 'Browse Listings | RoomDekho',
  '/login': 'Log In | RoomDekho',
  '/register': 'Create Account | RoomDekho',
  '/onboarding': 'Complete Profile | RoomDekho',
  '/profile': 'My Profile | RoomDekho',
}

function ScrollAndTitleManager() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    document.title = ROUTE_TITLES[pathname] || 'Page Not Found | RoomDekho'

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
