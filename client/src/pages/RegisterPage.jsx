import { useId, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, Building2, Eye, EyeOff, Search, UserPlus } from 'lucide-react'
import { AuthCardLayout } from '../components/auth/AuthCardLayout'
import { LoadingScreen } from '../components/auth/LoadingScreen'
import { Button } from '../components/common/Button'
import { useAuth } from '../context/AuthContext'
import {
  validateEmail,
  validateFullName,
  validatePassword,
} from '../utils/authValidation'

const ROLE_CHOICES = [
  {
    value: 'renter',
    label: 'Looking for a room',
    subtitle: 'Renter',
    icon: Search,
  },
  {
    value: 'owner',
    label: 'Listing a property',
    subtitle: 'Property Owner',
    icon: Building2,
  },
]

export function RegisterPage() {
  const {
    register,
    isAuthenticated,
    loading,
    needsOnboarding,
    authError,
    clearAuthError,
  } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [role, setRole] = useState('renter')
  const [showPassword, setShowPassword] = useState(false)
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const nameId = useId()
  const nameErrId = useId()
  const emailId = useId()
  const emailErrId = useId()
  const passwordId = useId()
  const passwordErrId = useId()
  const confirmId = useId()
  const confirmErrId = useId()

  if (loading) {
    return <LoadingScreen message="Checking your session..." />
  }

  if (isAuthenticated && !submitting) {
    return <Navigate to={needsOnboarding ? '/onboarding' : '/profile'} replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError('')
    clearAuthError()

    const errors = {
      fullName: validateFullName(fullName),
      email: validateEmail(email),
      password: validatePassword(password, { isNew: true }),
      confirmPassword:
        confirmPassword !== password ? 'Passwords do not match.' : '',
    }
    setFieldErrors(errors)

    if (
      errors.fullName ||
      errors.email ||
      errors.password ||
      errors.confirmPassword
    ) {
      return
    }

    setSubmitting(true)
    try {
      await register({ fullName, email, password, role })
      const fromPath = location.state?.from?.pathname
        ? `${location.state.from.pathname}${location.state.from.search || ''}`
        : '/profile'
      navigate(fromPath, { replace: true })
    } catch (error) {
      if (error.needsOnboarding) {
        navigate('/onboarding', { replace: true })
        return
      }
      setSubmitError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  const bannerError = submitError || authError

  return (
    <AuthCardLayout
      title="Create your account"
      subtitle="Join RoomDekho as a renter or property owner. Guests can still browse listings without signing up."
      footer={
        <>
          Already have an account?{' '}
          <Link
            to="/login"
            state={location.state}
            className="font-semibold text-brand-700 hover:text-brand-800 hover:underline"
          >
            Log in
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

      <form onSubmit={handleSubmit} noValidate className="space-y-4.5">
        {/* Role Selection (renter or owner only) */}
        <fieldset>
          <legend className="mb-2 block text-sm font-semibold text-slate-800">
            I am joining as
          </legend>
          <div className="grid grid-cols-2 gap-3">
            {ROLE_CHOICES.map((choice) => {
              const Icon = choice.icon
              const selected = role === choice.value
              return (
                <label
                  key={choice.value}
                  className={`flex cursor-pointer flex-col items-start rounded-xl border p-3 transition-colors ${
                    selected
                      ? 'border-brand-600 bg-brand-50 text-brand-900 ring-1 ring-brand-600'
                      : 'border-slate-200 bg-slate-50/70 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="role"
                    value={choice.value}
                    checked={selected}
                    onChange={() => setRole(choice.value)}
                    className="sr-only"
                  />
                  <Icon
                    className={`h-5 w-5 ${
                      selected ? 'text-brand-700' : 'text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="mt-2 text-xs font-bold leading-tight">
                    {choice.subtitle}
                  </span>
                  <span className="mt-0.5 text-[11px] leading-tight text-slate-600">
                    {choice.label}
                  </span>
                </label>
              )
            })}
          </div>
        </fieldset>

        <div>
          <label
            htmlFor={nameId}
            className="mb-1.5 block text-sm font-semibold text-slate-800"
          >
            Full name
          </label>
          <input
            id={nameId}
            name="fullName"
            type="text"
            autoComplete="name"
            required
            value={fullName}
            onChange={(event) => {
              setFullName(event.target.value)
              if (fieldErrors.fullName) {
                setFieldErrors((prev) => ({ ...prev, fullName: '' }))
              }
            }}
            aria-invalid={Boolean(fieldErrors.fullName)}
            aria-describedby={fieldErrors.fullName ? nameErrId : undefined}
            placeholder="Asha Rao"
            className="min-h-12 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-600 focus:bg-white sm:text-sm"
          />
          {fieldErrors.fullName ? (
            <p id={nameErrId} className="mt-1.5 text-xs font-medium text-rose-700">
              {fieldErrors.fullName}
            </p>
          ) : null}
        </div>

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
              autoComplete="new-password"
              required
              minLength={6}
              value={password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: '' }))
                }
              }}
              aria-invalid={Boolean(fieldErrors.password)}
              aria-describedby={fieldErrors.password ? passwordErrId : undefined}
              placeholder="At least 6 characters"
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

        <div>
          <label
            htmlFor={confirmId}
            className="mb-1.5 block text-sm font-semibold text-slate-800"
          >
            Confirm password
          </label>
          <input
            id={confirmId}
            name="confirmPassword"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(event) => {
              setConfirmPassword(event.target.value)
              if (fieldErrors.confirmPassword) {
                setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }))
              }
            }}
            aria-invalid={Boolean(fieldErrors.confirmPassword)}
            aria-describedby={fieldErrors.confirmPassword ? confirmErrId : undefined}
            placeholder="Re-enter your password"
            className="min-h-12 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-600 focus:bg-white sm:text-sm"
          />
          {fieldErrors.confirmPassword ? (
            <p id={confirmErrId} className="mt-1.5 text-xs font-medium text-rose-700">
              {fieldErrors.confirmPassword}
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
          <UserPlus className="h-4 w-4" aria-hidden="true" />
          <span>{submitting ? 'Creating account...' : 'Create account'}</span>
        </Button>
      </form>
    </AuthCardLayout>
  )
}
