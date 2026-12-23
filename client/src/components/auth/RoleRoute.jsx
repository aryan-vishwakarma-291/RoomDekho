import { ShieldAlert } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { EmptyState } from '../common/EmptyState'
import { LoadingScreen } from './LoadingScreen'

export function RoleRoute({ allowedRoles, children }) {
  const { userProfile, loading, profileLoading } = useAuth()

  if (loading || profileLoading) {
    return <LoadingScreen message="Checking access permissions..." />
  }

  if (!userProfile || !allowedRoles.includes(userProfile.role)) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <EmptyState
          icon={ShieldAlert}
          title="Access restricted"
          description="Your current account role does not have permission to view this page. Backend authorization also enforces this rule."
          actionLabel="Go to profile"
          actionTo="/profile"
        />
      </div>
    )
  }

  return children
}
