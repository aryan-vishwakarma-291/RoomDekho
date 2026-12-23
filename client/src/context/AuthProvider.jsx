import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  browserLocalPersistence,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
  updateProfile as updateFirebaseProfile,
} from 'firebase/auth'
import {
  fetchCurrentUser,
  syncUserProfile,
  updateCurrentUserProfile,
} from '../services/api'
import {
  firebaseAuth,
  isFirebaseConfigured,
  mapFirebaseError,
} from '../services/firebase'
import { AuthContext } from './AuthContext'

export function AuthProvider({ children }) {
  const [firebaseUser, setFirebaseUser] = useState(null)
  const [userProfile, setUserProfile] = useState(null)
  const [loading, setLoading] = useState(isFirebaseConfigured)
  const [profileLoading, setProfileLoading] = useState(false)
  const [needsOnboarding, setNeedsOnboarding] = useState(false)
  const [authError, setAuthError] = useState('')

  // Prevent onAuthStateChanged from racing with explicit register/login sync calls.
  const suppressObserverRef = useRef(false)

  const clearAuthState = useCallback(() => {
    setFirebaseUser(null)
    setUserProfile(null)
    setNeedsOnboarding(false)
    setProfileLoading(false)
  }, [])

  const loadBackendProfile = useCallback(async (user) => {
    setProfileLoading(true)
    setAuthError('')
    try {
      const token = await user.getIdToken()
      const profile = await fetchCurrentUser(token)
      setUserProfile(profile)
      setNeedsOnboarding(false)
      return { profile, needsOnboarding: false }
    } catch (error) {
      if (error?.status === 404 && error?.code === 'USER_NOT_FOUND') {
        setUserProfile(null)
        setNeedsOnboarding(true)
        return { profile: null, needsOnboarding: true }
      }
      if (error?.status === 403 && error?.code === 'ACCOUNT_SUSPENDED') {
        setAuthError(error.message)
        setUserProfile(null)
        setNeedsOnboarding(false)
        if (firebaseAuth) {
          await signOut(firebaseAuth)
        }
        setFirebaseUser(null)
        throw error
      }
      setUserProfile(null)
      setNeedsOnboarding(false)
      setAuthError(error?.message || 'Could not load your account profile.')
      return { profile: null, needsOnboarding: false, error }
    } finally {
      setProfileLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!isFirebaseConfigured || !firebaseAuth) {
      return undefined
    }

    setPersistence(firebaseAuth, browserLocalPersistence).catch(() => {
      // Fall back to Firebase default persistence if storage is restricted.
    })

    const unsubscribe = onAuthStateChanged(firebaseAuth, async (user) => {
      if (suppressObserverRef.current) {
        return
      }

      if (!user) {
        clearAuthState()
        setLoading(false)
        return
      }

      setFirebaseUser(user)
      try {
        await loadBackendProfile(user)
      } catch {
        // Suspended error already surfaced via authError & signed out.
      } finally {
        setLoading(false)
      }
    })

    return () => unsubscribe()
  }, [clearAuthState, loadBackendProfile])

  const ensureConfigured = () => {
    if (!isFirebaseConfigured || !firebaseAuth) {
      throw new Error(
        'Firebase client configuration is missing. Copy client/.env.example to client/.env and add your VITE_FIREBASE_* keys.',
      )
    }
  }

  const register = useCallback(async ({ fullName, email, password, role }) => {
    ensureConfigured()
    setAuthError('')
    suppressObserverRef.current = true

    try {
      const credential = await createUserWithEmailAndPassword(
        firebaseAuth,
        email.trim(),
        password,
      )
      const user = credential.user
      await updateFirebaseProfile(user, { displayName: fullName.trim() })

      const token = await user.getIdToken(true)
      const profile = await syncUserProfile(token, {
        fullName: fullName.trim(),
        role,
      })

      setFirebaseUser(user)
      setUserProfile(profile)
      setNeedsOnboarding(false)
      return { user, profile }
    } catch (error) {
      const friendlyMessage = error?.code?.startsWith?.('auth/')
        ? mapFirebaseError(error)
        : error?.message || 'Could not complete registration. Please try again.'

      // If Firebase user was created but backend sync failed, leave user signed in
      // with needsOnboarding=true so they can retry profile setup cleanly.
      if (firebaseAuth.currentUser && !error?.code?.startsWith?.('auth/')) {
        setFirebaseUser(firebaseAuth.currentUser)
        setUserProfile(null)
        setNeedsOnboarding(true)
      }

      setAuthError(friendlyMessage)
      const wrapped = new Error(friendlyMessage)
      wrapped.needsOnboarding = Boolean(
        firebaseAuth.currentUser && !error?.code?.startsWith?.('auth/'),
      )
      throw wrapped
    } finally {
      suppressObserverRef.current = false
      setLoading(false)
    }
  }, [])

  const login = useCallback(
    async ({ email, password }) => {
      ensureConfigured()
      setAuthError('')
      suppressObserverRef.current = true

      try {
        const credential = await signInWithEmailAndPassword(
          firebaseAuth,
          email.trim(),
          password,
        )
        const user = credential.user
        setFirebaseUser(user)
        const result = await loadBackendProfile(user)
        return { user, ...result }
      } catch (error) {
        const friendlyMessage = error?.code?.startsWith?.('auth/')
          ? mapFirebaseError(error)
          : error?.message || 'Sign in failed. Please try again.'
        setAuthError(friendlyMessage)
        throw new Error(friendlyMessage)
      } finally {
        suppressObserverRef.current = false
        setLoading(false)
      }
    },
    [loadBackendProfile],
  )

  const completeOnboarding = useCallback(async ({ fullName, role }) => {
    ensureConfigured()
    const currentUser = firebaseAuth.currentUser
    if (!currentUser) {
      throw new Error('Please sign in first to finish setting up your profile.')
    }

    setProfileLoading(true)
    setAuthError('')
    try {
      const token = await currentUser.getIdToken(true)
      const profile = await syncUserProfile(token, {
        fullName: fullName.trim(),
        role,
      })
      setUserProfile(profile)
      setNeedsOnboarding(false)
      return profile
    } catch (error) {
      const message = error?.message || 'Could not save your profile. Please try again.'
      setAuthError(message)
      throw new Error(message)
    } finally {
      setProfileLoading(false)
    }
  }, [])

  const updateProfile = useCallback(async (updates) => {
    ensureConfigured()
    const currentUser = firebaseAuth.currentUser
    if (!currentUser) {
      throw new Error('You must be signed in to update your profile.')
    }

    setProfileLoading(true)
    setAuthError('')
    try {
      const token = await currentUser.getIdToken()
      const updated = await updateCurrentUserProfile(token, updates)
      setUserProfile(updated)
      return updated
    } catch (error) {
      const message = error?.message || 'Could not update profile.'
      setAuthError(message)
      throw new Error(message)
    } finally {
      setProfileLoading(false)
    }
  }, [])

  const refreshProfile = useCallback(async () => {
    if (!firebaseAuth?.currentUser) return null
    const result = await loadBackendProfile(firebaseAuth.currentUser)
    return result.profile
  }, [loadBackendProfile])

  const logout = useCallback(async () => {
    setAuthError('')
    if (firebaseAuth) {
      await signOut(firebaseAuth)
    }
    clearAuthState()
  }, [clearAuthState])

  const getIdToken = useCallback(async (forceRefresh = false) => {
    if (!firebaseAuth?.currentUser) return null
    return firebaseAuth.currentUser.getIdToken(forceRefresh)
  }, [])

  const clearAuthError = useCallback(() => setAuthError(''), [])

  const value = useMemo(
    () => ({
      firebaseUser,
      userProfile,
      isAuthenticated: Boolean(firebaseUser),
      isConfigured: isFirebaseConfigured,
      loading,
      profileLoading,
      needsOnboarding,
      authError,
      clearAuthError,
      register,
      login,
      logout,
      completeOnboarding,
      updateProfile,
      refreshProfile,
      getIdToken,
    }),
    [
      firebaseUser,
      userProfile,
      loading,
      profileLoading,
      needsOnboarding,
      authError,
      clearAuthError,
      register,
      login,
      logout,
      completeOnboarding,
      updateProfile,
      refreshProfile,
      getIdToken,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
