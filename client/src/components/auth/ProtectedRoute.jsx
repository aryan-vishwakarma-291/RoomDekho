import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { LoadingScreen } from './LoadingScreen'

export function ProtectedRoute({ children, allowOnboarding = false }) {
  const { isAuthenticated, loading, needsOnboarding } = useAuth()
  const location = useLocation()

  if (loading) {
    return <LoadingScreen message="Verifying your account..." />
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  if (needsOnboarding && !allowOnboarding) {
    return <Navigate to="/onboarding" state={{ from: location }} replace />
  }

  return children
}
