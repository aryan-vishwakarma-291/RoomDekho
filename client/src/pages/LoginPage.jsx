import { useId, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, Eye, EyeOff, LogIn } from 'lucide-react'
import { AuthCardLayout } from '../components/auth/AuthCardLayout'
import { LoadingScreen } from '../components/auth/LoadingScreen'
import { Button } from '../components/common/Button'
import { useAuth } from '../context/AuthContext'
import { validateEmail, validatePassword } from '../utils/authValidation'

export function LoginPage() {
  const {
    login,
    isAuthenticated,
    loading,
    needsOnboarding,
    authError,
    clearAuthError,
  } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const emailId = useId()
  const emailErrId = useId()
  const passwordId = useId()
  const passwordErrId = useId()

  const fromPath = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/profile'

  if (loading) {
    return <LoadingScreen message="Checking your session..." />
  }

  if (isAuthenticated && !submitting) {
    return <Navigate to={needsOnboarding ? '/onboarding' : fromPath} replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError('')
    clearAuthError()

    const errors = {
      email: validateEmail(email),
      password: validatePassword(password),
    }
    setFieldErrors(errors)

    if (errors.email || errors.password) {
      return
    }

    setSubmitting(true)
    try {
      const result = await login({ email, password })
      if (result.needsOnboarding) {
        navigate('/onboarding', { replace: true, state: { from: location.state?.from } })
      } else {
        navigate(fromPath, { replace: true })
      }
    } catch (error) {
      setSubmitError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  const bannerError = submitError || authError

  return (
    <AuthCardLayout
      title="Welcome back"
      subtitle="Log in to manage your RoomDekho profile, saved listings, enquiries, and messages."
      footer={
        <>
          New to RoomDekho?{' '}
          <Link
            to="/register"
            state={location.state}
            className="font-semibold text-brand-700 hover:text-brand-800 hover:underline"
          >
            Create an account
          </Link>
        </>
      }
    >
      {bannerError ? (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{bannerError}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <div>
          <label
            htmlFor={emailId}
            className="mb-1.5 block text-sm font-semibold text-slate-800"
          >
            Email address
          </label>
          <input
            id={emailId}
            name="email"
            type="email"
            autoComplete="email"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            required
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: '' }))
              }
            }}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? emailErrId : undefined}
            placeholder="you@example.com"
            className="min-h-12 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-600 focus:bg-white sm:text-sm"
          />
          {fieldErrors.email ? (
            <p id={emailErrId} className="mt-1.5 text-xs font-medium text-rose-700">
              {fieldErrors.email}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor={passwordId}
            className="mb-1.5 block text-sm font-semibold text-slate-800"
          >
            Password
          </label>
          <div className="relative">
            <input
              id={passwordId}
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: '' }))
                }
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? passwordErrId : undefined}
              placeholder="Enter your password"
              className="min-h-12 w-full rounded-xl border border-slate-300 bg-slate-50/70 py-2.5 pr-12 pl-3.5 text-base text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-600 focus:bg-white sm:text-sm"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-pressed={showPassword}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="absolute top-1/2 right-1.5 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/70 hover:text-slate-800"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
          {fieldErrors.password ? (
            <p id={passwordErrId} className="mt-1.5 text-xs font-medium text-rose-700">
              {fieldErrors.password}
            </p>
          ) : null}
        </div>

        <Button
          type="submit"
          variant="primary"
          size="lg"
          loading={submitting}
          className="w-full"
        >
          <LogIn className="h-4 w-4" aria-hidden="true" />
          <span>{submitting ? 'Logging in...' : 'Log in'}</span>
        </Button>
      </form>
    </AuthCardLayout>
  )
}
