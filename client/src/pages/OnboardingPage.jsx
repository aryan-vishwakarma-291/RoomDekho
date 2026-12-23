import { useId, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AlertCircle, Building2, CheckCircle2, Search } from 'lucide-react'
import { AuthCardLayout } from '../components/auth/AuthCardLayout'
import { Button } from '../components/common/Button'
import { useAuth } from '../context/AuthContext'
import { validateFullName } from '../utils/authValidation'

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

export function OnboardingPage() {
  const { firebaseUser, userProfile, needsOnboarding, completeOnboarding, logout } =
    useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [fullName, setFullName] = useState(firebaseUser?.displayName || '')
  const [role, setRole] = useState('renter')
  const [fieldError, setFieldError] = useState('')
  const [submitError, setSubmitError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const nameId = useId()
  const nameErrId = useId()

  if (userProfile && !needsOnboarding) {
    return <Navigate to="/profile" replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError('')

    const err = validateFullName(fullName)
    setFieldError(err)
    if (err) return

    setSubmitting(true)
    try {
      await completeOnboarding({ fullName, role })
      const fromPath = location.state?.from?.pathname
        ? `${location.state.from.pathname}${location.state.from.search || ''}`
        : '/profile'
      navigate(fromPath, { replace: true })
    } catch (error) {
      setSubmitError(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthCardLayout
      title="Finish setting up your profile"
      subtitle={`Signed in as ${firebaseUser?.email || 'your account'}. Choose how you plan to use RoomDekho.`}
      footer={
        <button
          type="button"
          onClick={logout}
          className="font-semibold text-slate-600 hover:text-slate-900 hover:underline"
        >
          Sign out and use a different account
        </button>
      }
    >
      {submitError ? (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <fieldset>
          <legend className="mb-2 block text-sm font-semibold text-slate-800">
            Select your account role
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
              if (fieldError) setFieldError('')
            }}
            aria-invalid={Boolean(fieldError)}
            aria-describedby={fieldError ? nameErrId : undefined}
            placeholder="Asha Rao"
            className="min-h-12 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 transition-colors focus:border-brand-600 focus:bg-white sm:text-sm"
          />
          {fieldError ? (
            <p id={nameErrId} className="mt-1.5 text-xs font-medium text-rose-700">
              {fieldError}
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
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>{submitting ? 'Saving profile...' : 'Save and continue'}</span>
        </Button>
      </form>
    </AuthCardLayout>
  )
}
