import { useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
} from 'lucide-react'
import { Badge } from '../components/common/Badge'
import { Button } from '../components/common/Button'
import { useAuth } from '../context/AuthContext'
import {
  getRoleLabel,
  validateCity,
  validateFullName,
  validatePhone,
} from '../utils/authValidation'

export function ProfilePage() {
  const {
    firebaseUser,
    userProfile,
    profileLoading,
    authError,
    updateProfile,
    refreshProfile,
    logout,
  } = useAuth()
  const navigate = useNavigate()

  const [fullName, setFullName] = useState(userProfile?.fullName || '')
  const [phone, setPhone] = useState(userProfile?.phone || '')
  const [city, setCity] = useState(userProfile?.city || '')
  const [fieldErrors, setFieldErrors] = useState({})
  const [statusMessage, setStatusMessage] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const nameId = useId()
  const phoneId = useId()
  const cityId = useId()

  const handleSave = async (event) => {
    event.preventDefault()
    setStatusMessage('')
    setErrorMessage('')

    const errors = {
      fullName: validateFullName(fullName),
      phone: validatePhone(phone),
      city: validateCity(city),
    }
    setFieldErrors(errors)

    if (errors.fullName || errors.phone || errors.city) {
      return
    }

    try {
      const updated = await updateProfile({
        fullName: fullName.trim(),
        phone: phone.trim(),
        city: city.trim(),
      })
      setFullName(updated.fullName)
      setPhone(updated.phone || '')
      setCity(updated.city || '')
      setStatusMessage('Your profile details have been saved.')
    } catch (error) {
      setErrorMessage(error.message)
    }
  }

  const handleLogout = async () => {
    await logout()
    navigate('/', { replace: true })
  }

  const handleRetry = async () => {
    setErrorMessage('')
    const loaded = await refreshProfile()
    if (loaded) {
      setFullName(loaded.fullName || '')
      setPhone(loaded.phone || '')
      setCity(loaded.city || '')
    }
  }

  const displayError = errorMessage || authError

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            Account Profile
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {userProfile?.fullName || firebaseUser?.displayName || 'Your Account'}
          </h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-600">
            <Mail className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <span>{userProfile?.email || firebaseUser?.email}</span>
          </p>
        </div>
        <Button variant="outline" onClick={handleLogout} className="shrink-0">
          <LogOut className="h-4 w-4" aria-hidden="true" />
          <span>Log out</span>
        </Button>
      </div>

      {/* Role & Status Summary */}
      <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-card">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <User className="h-6 w-6" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-slate-900">
            Verified account status
          </p>
          <p className="text-xs text-slate-600">
            Role and account status are enforced by the RoomDekho server and
            cannot be edited here.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">{getRoleLabel(userProfile?.role)}</Badge>
          <Badge
            tone={userProfile?.status === 'suspended' ? 'occupied' : 'available'}
            showStatusIcon
          >
            {userProfile?.status === 'suspended' ? 'Suspended' : 'Active'}
          </Badge>
        </div>
      </div>

      {displayError ? (
        <div
          role="alert"
          className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            <span>{displayError}</span>
          </div>
          {!userProfile ? (
            <Button variant="outline" size="sm" onClick={handleRetry}>
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Retry
            </Button>
          ) : null}
        </div>
      ) : null}

      {statusMessage ? (
        <div
          role="status"
          className="mt-6 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-800"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      ) : null}

      {userProfile ? (
        <form
          onSubmit={handleSave}
          noValidate
          className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-card space-y-5"
        >
          <div className="border-b border-slate-100 pb-3">
            <h2 className="text-lg font-bold text-slate-900">Profile details</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Changes are saved directly to your MongoDB profile via{' '}
              <code>PATCH /api/users/me</code>.
            </p>
          </div>

          <div>
            <label
              htmlFor={nameId}
              className="mb-1.5 block text-sm font-semibold text-slate-800"
            >
              Full name
            </label>
            <input
              id={nameId}
              type="text"
              required
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value)
                if (fieldErrors.fullName) {
                  setFieldErrors((prev) => ({ ...prev, fullName: '' }))
                }
              }}
              aria-invalid={Boolean(fieldErrors.fullName)}
              className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white"
            />
            {fieldErrors.fullName ? (
              <p className="mt-1.5 text-xs font-medium text-rose-700">
                {fieldErrors.fullName}
              </p>
            ) : null}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor={phoneId}
                className="mb-1.5 block text-sm font-semibold text-slate-800"
              >
                Phone number (optional)
              </label>
              <input
                id={phoneId}
                type="tel"
                autoComplete="tel"
                value={phone}
                onChange={(event) => {
                  setPhone(event.target.value)
                  if (fieldErrors.phone) {
                    setFieldErrors((prev) => ({ ...prev, phone: '' }))
                  }
                }}
                aria-invalid={Boolean(fieldErrors.phone)}
                placeholder="+91 98765 43210"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white"
              />
              {fieldErrors.phone ? (
                <p className="mt-1.5 text-xs font-medium text-rose-700">
                  {fieldErrors.phone}
                </p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor={cityId}
                className="mb-1.5 block text-sm font-semibold text-slate-800"
              >
                City (optional)
              </label>
              <input
                id={cityId}
                type="text"
                value={city}
                onChange={(event) => {
                  setCity(event.target.value)
                  if (fieldErrors.city) {
                    setFieldErrors((prev) => ({ ...prev, city: '' }))
                  }
                }}
                aria-invalid={Boolean(fieldErrors.city)}
                placeholder="Bengaluru"
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-900 focus:border-brand-600 focus:bg-white"
              />
              {fieldErrors.city ? (
                <p className="mt-1.5 text-xs font-medium text-rose-700">
                  {fieldErrors.city}
                </p>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Protected by Firebase ID token verification
            </span>
            <Button type="submit" variant="primary" loading={profileLoading}>
              Save changes
            </Button>
          </div>
        </form>
      ) : null}
    </section>
  )
}
